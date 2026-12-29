"""An app's pipelines: a run is stored with what its stages were given and gave, and
labels say what of an input's output is true."""

import datetime
from pathlib import Path

import pytest
from pydantic import BaseModel
from sqlalchemy import select

from skelett.pipelines import (
    Author,
    InputOrigin,
    LabelStatus,
    Pipeline,
    PipelineEvaluationModel,
    PipelineInputModel,
    PipelineOutputModel,
    PipelineRepo,
    PipelineRunModel,
    Pipelines,
    PipelineStageRunModel,
    RunStatus,
    SignalKind,
    SignalSource,
    SignalStatus,
    Split,
    Stage,
    code_version,
    split_of,
)
from skelett.ports import ClockPort
from skelett.testing import Client

from .conftest import tests


class TextSchema(BaseModel):
    text: str


class WordsSchema(BaseModel):
    words: list[str]


class NamesSchema(BaseModel):
    names: list[str]


class CountSchema(BaseModel):
    count: int


class SplitStage(Stage[TextSchema, WordsSchema]):
    id = "split"
    version = "s1"

    async def run(self, text: TextSchema) -> WordsSchema:
        return WordsSchema(words=text.text.split())


class PickStage(Stage[WordsSchema, NamesSchema]):
    """The words written with a capital. It cannot read "boom"."""

    id = "pick"
    version = "p1"

    async def run(self, input: WordsSchema) -> NamesSchema:
        if "boom" in input.words:
            raise ValueError("boom is no word")
        return NamesSchema(names=[word for word in input.words if word.istitle()])


class CountStage(Stage[NamesSchema, CountSchema]):
    id = "count"
    version = "c1"

    async def run(self, input: NamesSchema) -> CountSchema:
        return CountSchema(count=len(input.names))


class Store:
    """An object store held in memory."""

    def __init__(self) -> None:
        self.objects: dict[str, bytes] = {}

    async def put(self, key: str, content: bytes) -> None:
        self.objects[key] = content

    async def get(self, key: str) -> bytes:
        return self.objects[key]


NAMES = Pipeline("names", "Names", (SplitStage, PickStage, CountStage))
store = Store()
pipelines = Pipelines([NAMES], store=store)


async def _run(record: tuple[str, str], text: str, split: Split | None = None) -> str:
    """Runs the pipeline on the text, and gives the run's id."""
    given = TextSchema(text=text)
    async with pipelines.run(NAMES, record, given, split=split) as run:
        words = await run.stage(SplitStage(), given)
        names = await run.stage(PickStage(), words)
        await run.stage(CountStage(), names)
        for name in names.names:
            run.gives("name", name)
    return run.id


async def _stages(repo: PipelineRepo, run_id: str) -> list[PipelineStageRunModel]:
    return list(
        await repo.session.scalars(
            select(PipelineStageRunModel)
            .where(PipelineStageRunModel.run_id == run_id)
            .order_by(PipelineStageRunModel.position)
        )
    )


async def _outputs(repo: PipelineRepo, run_id: str) -> list[PipelineOutputModel]:
    return list(
        await repo.session.scalars(
            select(PipelineOutputModel)
            .where(PipelineOutputModel.run_id == run_id)
            .order_by(PipelineOutputModel.created_at, PipelineOutputModel.id)
        )
    )


def test_a_run_is_stored_with_what_each_stage_was_given_and_gave() -> None:
    async def test(client: Client) -> None:
        run_id = await _run(("note", "note_1"), "Ada met Bob today")

        async with PipelineRepo.open() as repo:
            kept = await repo.input("names", ("note", "note_1"))
            assert kept is not None
            assert kept.origin == InputOrigin.LIVE and kept.label_status is None
            run = await repo.session.get_one(PipelineRunModel, run_id)
            assert (run.input_id, run.status, run.error) == (
                kept.id,
                RunStatus.SUCCEEDED,
                None,
            )
            assert run.version == NAMES.version
            stages = await _stages(repo, run_id)
            outputs = await _outputs(repo, run_id)

        assert [(stage.stage, stage.version, stage.status) for stage in stages] == [
            ("split", "s1", RunStatus.SUCCEEDED),
            ("pick", "p1", RunStatus.SUCCEEDED),
            ("count", "c1", RunStatus.SUCCEEDED),
        ]
        # The store has each payload as the stage read and wrote it.
        payloads = [
            (store.objects[stage.input_key], store.objects[stage.output_key or ""])
            for stage in stages
        ]
        assert payloads == [
            (b'{"text":"Ada met Bob today"}', b'{"words":["Ada","met","Bob","today"]}'),
            (b'{"words":["Ada","met","Bob","today"]}', b'{"names":["Ada","Bob"]}'),
            (b'{"names":["Ada","Bob"]}', b'{"count":2}'),
        ]
        # The same content is one object: what a stage gave is what the next was given.
        assert stages[1].input_key == stages[0].output_key
        assert kept.content_key == stages[0].input_key
        assert [(output.key, output.value) for output in outputs] == [
            ("name", "Ada"),
            ("name", "Bob"),
        ]
        assert all(output.record_kind is None for output in outputs)

    tests.with_app(test)


def test_an_input_is_one_however_often_it_is_run_and_keeps_its_split() -> None:
    async def test(client: Client) -> None:
        record = ("note", "note_2")
        # The split the app says is another than the one a hash would give.
        said = Split.HOLDOUT if split_of("names", record) == Split.DEV else Split.DEV
        first = await _run(record, "Ada", split=said)
        second = await _run(record, "Ada and Bob")

        async with PipelineRepo.open() as repo:
            inputs = list(await repo.session.scalars(select(PipelineInputModel)))
            runs = list(await repo.session.scalars(select(PipelineRunModel)))
        assert len(inputs) == 1 and inputs[0].split == said
        # What it was given is what its first run read.
        assert store.objects[inputs[0].content_key] == b'{"text":"Ada"}'
        assert {run.id for run in runs} == {first, second}
        assert {run.input_id for run in runs} == {inputs[0].id}

    tests.with_app(test)


def test_a_split_is_the_same_wherever_it_is_asked_and_holds_one_in_five_out() -> None:
    records = [("note", f"note_{number}") for number in range(2000)]
    splits = [split_of("names", record) for record in records]
    assert splits == [split_of("names", record) for record in records]
    assert 0.17 < splits.count(Split.HOLDOUT) / len(splits) < 0.23
    # Another pipeline draws its own.
    assert splits != [split_of("others", record) for record in records]


def test_a_run_a_stage_failed_is_stored_as_failed_up_to_that_stage() -> None:
    async def test(client: Client) -> None:
        given = TextSchema(text="Ada boom")
        with pytest.raises(ValueError, match="boom is no word"):
            async with pipelines.run(NAMES, ("note", "note_3"), given) as run:
                words = await run.stage(SplitStage(), given)
                names = await run.stage(PickStage(), words)
                await run.stage(CountStage(), names)

        async with PipelineRepo.open() as repo:
            (stored,) = await repo.session.scalars(select(PipelineRunModel))
            stages = await _stages(repo, stored.id)
        assert (stored.status, stored.error) == (RunStatus.FAILED, "boom is no word")
        assert [(stage.stage, stage.status, stage.error) for stage in stages] == [
            ("split", RunStatus.SUCCEEDED, None),
            ("pick", RunStatus.FAILED, "boom is no word"),
        ]
        assert stages[0].output_key is not None and stages[1].output_key is None
        assert stages[1].finished_at is not None

    tests.with_app(test)


def test_a_value_is_traced_to_the_record_the_app_wrote_it_to() -> None:
    async def test(client: Client) -> None:
        run_id = await _run(("note", "note_4"), "Ada met Bob")

        # In the caller's transaction: what is not committed is not there.
        async with PipelineRepo.open() as repo:
            await repo.written(run_id, "name", "Ada", ("person", "pers_1"))
        async with PipelineRepo.open() as repo:
            assert all(o.record_kind is None for o in await _outputs(repo, run_id))

            await repo.written(run_id, "name", "Ada", ("person", "pers_1"), "name")
            # A value the run did not say it gave is traced all the same.
            await repo.written(run_id, "name", "Cy", ("person", "pers_2"))
            # Written to a second record, it is a second trace.
            await repo.written(run_id, "name", "Ada", ("person", "pers_3"))
            await repo.commit()

        async with PipelineRepo.open() as repo:
            traced = sorted(
                (str(o.value), o.record_kind, o.record_id, o.field)
                for o in await _outputs(repo, run_id)
            )
        assert traced == [
            ("Ada", "person", "pers_1", "name"),
            ("Ada", "person", "pers_3", None),
            ("Bob", None, None, None),
            ("Cy", "person", "pers_2", None),
        ]

    tests.with_app(test)


def test_labels_are_the_ones_that_stood_at_a_moment() -> None:
    async def test(client: Client) -> None:
        async with PipelineRepo.open() as repo:
            kept = await pipelines.keep_input(
                repo,
                NAMES,
                ("note", "note_5"),
                TextSchema(text="Ada met Bob"),
                origin=InputOrigin.IMPORTED,
            )
            assert kept.label_status is None
            ada = await repo.label(kept, "name", "Ada", holds=True, author=Author.AGENT)
            assert kept.label_status == LabelStatus.PARTIAL
            tests.later(60)
            met = await repo.label(
                kept, "name", "met", holds=False, author=Author.PERSON, note="no name"
            )
            tests.later(60)
            await repo.withdraw(ada)
            await repo.settle(kept, LabelStatus.COMPLETE)
            await repo.commit()

        async with PipelineRepo.open() as repo:
            again = await repo.input("names", ("note", "note_5"))
            assert again is not None
            assert again.origin == InputOrigin.IMPORTED
            assert again.label_status == LabelStatus.COMPLETE
            now = await repo.labels(kept.id)
            first = await repo.labels(kept.id, until=ada.created_at)
            both = await repo.labels(kept.id, until=met.created_at)
        assert [(label.value, label.holds) for label in now] == [("met", False)]
        assert [label.value for label in first] == ["Ada"]
        assert [label.value for label in both] == ["Ada", "met"]

    tests.with_app(test)


def test_the_last_word_on_a_value_is_the_one_that_stands() -> None:
    async def test(client: Client) -> None:
        async with PipelineRepo.open() as repo:
            kept = await pipelines.keep_input(
                repo,
                NAMES,
                ("note", "note_6"),
                TextSchema(text="Ada met Bob"),
                origin=InputOrigin.IMPORTED,
            )
            await repo.label(kept, "name", "Bob", holds=True, author=Author.AGENT)
            await repo.label(kept, "name", "Ada", holds=True, author=Author.AGENT)
            # The same value under another key is another thing said.
            guest = await repo.label(
                kept, "guest", "Bob", holds=True, author=Author.AGENT
            )
            tests.later(60)
            await repo.label(kept, "name", "Bob", holds=False, author=Author.PERSON)
            await repo.commit()

        async with PipelineRepo.open() as repo:
            now = await repo.labels(kept.id)
            before = await repo.labels(kept.id, until=guest.created_at)
        assert [(label.key, label.value, label.holds) for label in now] == [
            ("name", "Ada", True),
            ("guest", "Bob", True),
            ("name", "Bob", False),
        ]
        assert [(label.value, label.holds) for label in before] == [
            ("Bob", True),
            ("Ada", True),
            ("Bob", True),
        ]

    tests.with_app(test)


def test_a_pipeline_is_summed_up_as_declared_and_as_counted() -> None:
    class PickAnewStage(PickStage):
        version = "p2"

    anew = Pipeline("names", "Names", (SplitStage, PickAnewStage, CountStage))
    quiet = Pipeline("quiet", "Quiet", (SplitStage,))

    async def test(client: Client) -> None:
        await _run(("note", "note_7"), "Ada met Bob")
        await _run(("note", "note_7"), "Ada met Bob again")
        with pytest.raises(ValueError):
            await _run(("note", "note_8"), "boom")
        await _run(("note", "note_9"), "Cy")
        async with PipelineRepo.open() as repo:
            seven = await repo.input("names", ("note", "note_7"))
            nine = await repo.input("names", ("note", "note_9"))
            assert seven is not None and nine is not None
            await repo.label(seven, "name", "Ada", holds=True, author=Author.PERSON)
            await repo.settle(nine, LabelStatus.COMPLETE)
            for covered in (1, 2):
                repo.add(
                    PipelineEvaluationModel(
                        pipeline="names",
                        version=NAMES.version,
                        stage_versions={"split": "s1", "pick": "p1", "count": "c1"},
                        labels_until=ClockPort.now(),
                        split=Split.DEV,
                        inputs=2,
                        covered=covered,
                        wrong=0,
                        failed=0,
                        lost_by={"pick": 2 - covered},
                    )
                )
                await repo.flush()
                tests.later(60)
            await repo.commit()

        names, silent = await Pipelines([anew, quiet], store=store).summaries()
        assert (names.id, names.label, names.version) == (
            "names",
            "Names",
            anew.version,
        )
        assert [(stage.id, stage.version) for stage in names.stages] == [
            ("split", "s1"),
            ("pick", "p2"),
            ("count", "c1"),
        ]
        assert (names.inputs, names.partial, names.complete, names.undecidable) == (
            3,
            1,
            1,
            0,
        )
        assert (names.runs, names.failed_runs) == (4, 1)
        # They ran on the stages as they were, which the code is no longer.
        assert names.current_runs == 0
        assert names.last_run_at is not None
        assert [(e.split, e.covered, e.lost_by) for e in names.evaluations] == [
            (Split.DEV, 2, {"pick": 0})
        ]
        assert (silent.inputs, silent.runs, silent.last_run_at) == (0, 0, None)
        assert silent.evaluations == []
        current = (await pipelines.summaries())[0]
        assert current.current_runs == 4

    tests.with_app(test)


def test_a_report_reaches_a_pipeline_by_the_record_and_ends_in_labels() -> None:
    async def test(client: Client) -> None:
        # Two notes name Ada, and the app wrote her name to her person's record.
        first = await _run(("note", "note_7"), "Ada met Bob")
        again = await _run(("note", "note_7"), "Ada met Bob")
        other = await _run(("note", "note_8"), "Ada alone")
        async with PipelineRepo.open() as repo:
            for run_id in (first, again, other):
                await repo.written(run_id, "name", "Ada", ("person", "pers_ada"))
            await repo.commit()

        async with PipelineRepo.open() as repo:
            signal = await repo.report(
                ("person", "pers_ada"),
                SignalKind.WRONG,
                text="Ada was not in the second note",
                account_id=None,
            )
            assert (signal.source, signal.status) == (
                SignalSource.REPORT,
                SignalStatus.OPEN,
            )
            # It names no pipeline yet, so none counts it.
            assert (signal.pipeline, signal.input_id) == (None, None)
            assert await repo.signal_counts() == {}

            # The record leads to both notes, the first once though it ran twice
            # and by its latest run, and a note leads to itself.
            traces = await repo.traces(("person", "pers_ada"))
            notes = {input.record_id: output for input, output in traces}
            assert sorted(notes) == ["note_7", "note_8"] and len(traces) == 2
            latest = notes["note_7"]
            assert latest is not None and latest.run_id == again
            (itself,) = await repo.traces(("note", "note_8"))
            assert (itself[0].record_id, itself[1]) == ("note_8", None)
            assert await repo.traces(("person", "pers_bob")) == []

            eighth = next(input for input, _ in traces if input.record_id == "note_8")
            seventh = next(input for input, _ in traces if input.record_id == "note_7")
            with pytest.raises(ValueError, match="another input's run"):
                await repo.route(signal, eighth, latest)
            await repo.route(signal, eighth, notes["note_8"])
            assert (signal.pipeline, signal.input_id) == ("names", eighth.id)
            # Said again of the other note, which it is about from then on.
            await repo.route(signal, seventh, latest)
            assert (signal.input_id, signal.output_id) == (seventh.id, latest.id)

            # A label made before the signal is not of it, and it stays open.
            before = await repo.label(
                seventh, "name", "Bob", holds=True, author=Author.AGENT
            )
            before.created_at = signal.created_at - datetime.timedelta(minutes=1)
            with pytest.raises(ValueError, match="No label was made"):
                await repo.labelled(signal)
            assert signal.status == SignalStatus.OPEN
            made = await repo.label(
                seventh, "name", "Ada", holds=False, author=Author.PERSON
            )
            await repo.labelled(signal)
            assert (signal.status, made.signal_id, before.signal_id) == (
                SignalStatus.LABELLED,
                signal.id,
                None,
            )
            assert signal.resolved_at is not None
            with pytest.raises(ValueError, match="labelled already"):
                await repo.dismiss(signal, "too late")

            unclear = await repo.report(
                ("note", "note_8"), SignalKind.MISSING, text="Someone is missing"
            )
            with pytest.raises(ValueError, match="names no input"):
                await repo.labelled(unclear)
            await repo.route(unclear, eighth)
            open_one = await repo.report(
                ("note", "note_8"), SignalKind.MISSING, text="Cy is missing"
            )
            await repo.route(open_one, eighth)
            with pytest.raises(ValueError, match="for a reason"):
                await repo.dismiss(unclear, " ")
            await repo.dismiss(unclear, "The note names nobody else")
            assert (unclear.status, unclear.resolution) == (
                SignalStatus.DISMISSED,
                "The note names nobody else",
            )
            with pytest.raises(ValueError, match="dismissed already"):
                await repo.route(unclear, seventh)
            assert [found.id for found in await repo.signals()] == [
                open_one.id,
                unclear.id,
                signal.id,
            ]
            await repo.commit()

        # A dismissed signal is evidence of nothing, and is not counted as any.
        (names,) = await pipelines.summaries()
        assert (
            names.open_signals,
            names.positive_signals,
            names.missing_signals,
            names.wrong_signals,
        ) == (1, 0, 1, 1)

    tests.with_app(test)


def test_an_outcome_confirms_a_value_once_and_leaves_a_persons_word() -> None:
    async def test(client: Client) -> None:
        # A note names Ada and Bob, and the app wrote each name to its person.
        first = await _run(("note", "note_31"), "Ada met Bob")
        again = await _run(("note", "note_31"), "Ada met Bob")
        async with PipelineRepo.open() as repo:
            for run_id in (first, again):
                await repo.written(run_id, "name", "Ada", ("person", "pers_ada31"))
                await repo.written(run_id, "name", "Bob", ("person", "pers_bob31"))
            # A person said meanwhile that the note does not name Bob.
            given = await repo.input(NAMES.id, ("note", "note_31"))
            assert given is not None
            await repo.label(given, "name", "Bob", holds=False, author=Author.PERSON)
            await repo.commit()

        async with PipelineRepo.open() as repo:
            # A visit to Ada succeeded, which the note's naming her led to.
            ((given, ada),) = await repo.traces(("person", "pers_ada31"))
            assert ada is not None
            signal = await repo.confirmed(given, ada, ("visit", "vist_1"))
            assert signal is not None
            assert (signal.kind, signal.source, signal.status) == (
                SignalKind.POSITIVE,
                SignalSource.OUTCOME,
                SignalStatus.LABELLED,
            )
            assert (signal.pipeline, signal.input_id, signal.output_id) == (
                NAMES.id,
                given.id,
                ada.id,
            )
            assert (signal.record_kind, signal.record_id) == ("visit", "vist_1")
            # It ended in a label of its own: the note does name Ada.
            (says,) = [
                label for label in await repo.labels(given.id) if label.value == "Ada"
            ]
            assert (says.holds, says.author, says.signal_id) == (
                True,
                Author.OUTCOME,
                signal.id,
            )
            # Said again, of the earlier run's value too, it is the same outcome.
            assert await repo.confirmed(given, ada, ("visit", "vist_2")) is None
            earlier = next(
                output
                for output in await _outputs(repo, first)
                if output.value == "Ada"
            )
            assert await repo.confirmed(given, earlier, ("visit", "vist_3")) is None

            # Bob's is counted, and the person's word on him stands.
            ((_, bob),) = await repo.traces(("person", "pers_bob31"))
            assert bob is not None
            assert await repo.confirmed(given, bob, ("visit", "vist_4")) is not None
            (of_bob,) = [
                label for label in await repo.labels(given.id) if label.value == "Bob"
            ]
            assert (of_bob.holds, of_bob.author) == (False, Author.PERSON)

            # An output is confirmed for the input whose run gave it.
            other = await pipelines.keep_input(
                repo,
                NAMES,
                ("note", "note_32"),
                TextSchema(text="Cy"),
                origin=InputOrigin.LIVE,
            )
            with pytest.raises(ValueError, match="another input"):
                await repo.confirmed(other, ada, ("visit", "vist_5"))
            await repo.commit()

        # The pipeline counts both as evidence that it was right.
        async with PipelineRepo.open() as repo:
            counted = (await repo.signal_counts())[NAMES.id]
        assert counted == {(SignalKind.POSITIVE, SignalStatus.LABELLED): 2}

    tests.with_app(test)


def test_what_a_person_did_with_a_value_is_a_signal_and_their_label() -> None:
    async def test(client: Client) -> None:
        # A note names Ada and Bob, and the app wrote each name to its person.
        first = await _run(("note", "note_41"), "Ada met Bob")
        again = await _run(("note", "note_41"), "Ada met Bob")
        async with PipelineRepo.open() as repo:
            for run_id in (first, again):
                await repo.written(run_id, "name", "Ada", ("person", "pers_ada41"))
                await repo.written(run_id, "name", "Bob", ("person", "pers_bob41"))
            given = await repo.input(NAMES.id, ("note", "note_41"))
            assert given is not None
            # An agent had said that the note names Bob.
            await repo.label(given, "name", "Bob", holds=True, author=Author.AGENT)
            await repo.commit()

        async with PipelineRepo.open() as repo:
            # Someone kept Ada on a visit they planned, and took Bob off it.
            ((given, ada),) = await repo.traces(("person", "pers_ada41"))
            ((_, bob),) = await repo.traces(("person", "pers_bob41"))
            assert ada is not None and bob is not None
            kept = await repo.acted(given, ada, ("visit", "vist_41"), kept=True)
            changed = await repo.acted(given, bob, ("visit", "vist_41"), kept=False)
            assert kept is not None and changed is not None
            assert [(s.kind, s.source, s.status) for s in (kept, changed)] == [
                (SignalKind.POSITIVE, SignalSource.ACTION, SignalStatus.LABELLED),
                (SignalKind.WRONG, SignalSource.ACTION, SignalStatus.LABELLED),
            ]
            assert (changed.record_kind, changed.record_id, changed.output_id) == (
                "visit",
                "vist_41",
                bob.id,
            )
            # Each ended in the person's label, which is the last word on the value.
            said = {label.value: label for label in await repo.labels(given.id)}
            assert [
                (said[name].holds, said[name].author, said[name].signal_id)
                for name in ("Ada", "Bob")
            ] == [
                (True, Author.PERSON, kept.id),
                (False, Author.PERSON, changed.id),
            ]
            # Done again, with the earlier run's value too, it is the same action.
            assert await repo.acted(given, ada, ("visit", "vist_42"), kept=True) is None
            earlier = next(o for o in await _outputs(repo, first) if o.value == "Bob")
            assert (
                await repo.acted(given, earlier, ("visit", "vist_42"), kept=False)
                is None
            )
            # An outcome is another source, and is counted beside it.
            assert await repo.confirmed(given, ada, ("visit", "vist_41")) is not None
            other = await pipelines.keep_input(
                repo,
                NAMES,
                ("note", "note_42"),
                TextSchema(text="Cy"),
                origin=InputOrigin.LIVE,
            )
            with pytest.raises(ValueError, match="another input"):
                await repo.acted(other, ada, ("visit", "vist_43"), kept=True)
            # A report about the input that was only kept for labelling.
            report = await repo.report(("note", "note_42"), SignalKind.WRONG, text="Cy")
            await repo.route(report, other)
            await repo.commit()

        # One input was run, and it has a signal of both kinds. The one that was
        # only kept for labelling was not run: its signal is counted, and it is no
        # share of the inputs that were run.
        (names,) = await pipelines.summaries()
        assert (names.inputs, names.run_inputs) == (2, 1)
        assert (names.positive_inputs, names.missing_inputs, names.wrong_inputs) == (
            1,
            0,
            1,
        )
        assert (names.positive_signals, names.wrong_signals) == (2, 2)

    tests.with_app(test)


def test_a_round_measures_on_the_set_it_began_with() -> None:
    async def test(client: Client) -> None:
        await _run(("note", "note_51"), "Ada")
        await _run(("note", "note_52"), "Bob")
        async with PipelineRepo.open() as repo:
            first = await repo.input(NAMES.id, ("note", "note_51"))
            second = await repo.input(NAMES.id, ("note", "note_52"))
            assert first is not None and second is not None
            await repo.label(first, "name", "Ada", holds=True, author=Author.AGENT)
            await repo.settle(first, LabelStatus.COMPLETE)
            before = await repo.report(
                ("note", "note_51"), SignalKind.MISSING, text="Someone is missing"
            )
            await repo.route(before, first)
            await repo.commit()
        # With no round yet, every signal is one it has not been improved on.
        (names,) = await pipelines.summaries()
        assert (names.signals_since_round, names.rounds) == (1, [])

        tests.later(60)
        async with PipelineRepo.open() as repo:
            round = await repo.open_round(
                NAMES.id, NAMES.version, branch="improve/names"
            )
            with pytest.raises(ValueError, match="open already"):
                await repo.open_round(NAMES.id, NAMES.version)
            assert await repo.changed_since(NAMES.id, round.labels_until) == set()
            await repo.commit()
        (names,) = await pipelines.summaries()
        assert names.signals_since_round == 0

        tests.later(60)
        await _run(("note", "note_51"), "Ada")
        await _run(("note", "note_53"), "Cy")
        async with PipelineRepo.open() as repo:
            open_one = await repo.round(NAMES.id)
            assert open_one is not None and open_one.id == round.id
            # Running an input again leaves its labels as they stood.
            since = round.labels_until
            assert await repo.changed_since(NAMES.id, since) == {("note", "note_53")}
            second = await repo.input(NAMES.id, ("note", "note_52"))
            assert second is not None
            await repo.settle(second, LabelStatus.UNDECIDABLE)
            assert await repo.changed_since(NAMES.id, since) == {
                ("note", "note_52"),
                ("note", "note_53"),
            }
            first = await repo.input(NAMES.id, ("note", "note_51"))
            assert first is not None
            (stands,) = await repo.labels(first.id)
            await repo.withdraw(stands)
            assert len(await repo.changed_since(NAMES.id, since)) == 3
            after = await repo.report(
                ("note", "note_53"), SignalKind.WRONG, text="Cy is no name"
            )
            third = await repo.input(NAMES.id, ("note", "note_53"))
            assert third is not None
            await repo.route(after, third)
            # What the round started from, and what it came to.
            for covered in (0, 1):
                repo.add(
                    PipelineEvaluationModel(
                        pipeline=NAMES.id,
                        version=f"v{covered}",
                        stage_versions={},
                        labels_until=since,
                        split=Split.DEV,
                        round_id=round.id,
                        inputs=1,
                        covered=covered,
                        wrong=0,
                        failed=0,
                        lost_by={},
                    )
                )
                await repo.flush()
                tests.later(60)
            await repo.close_round(open_one, "v1", note="Reads a name alone")
            with pytest.raises(ValueError, match="closed already"):
                await repo.close_round(open_one, "v2")
            assert await repo.round(NAMES.id) is None
            await repo.commit()

        (names,) = await pipelines.summaries()
        (shown,) = names.rounds
        assert (shown.opened_at, shown.branch, shown.note) == (
            since,
            "improve/names",
            "Reads a name alone",
        )
        assert (shown.base_version, shown.result_version) == (NAMES.version, "v1")
        assert shown.closed_at is not None
        assert [(e.version, e.covered) for e in shown.evaluations] == [
            ("v0", 0),
            ("v1", 1),
        ]
        # The signal made since the round opened is the one still to learn from.
        assert names.signals_since_round == 1

    tests.with_app(test)


def test_a_pipeline_is_declared_of_its_own_stages() -> None:
    class PickAnewStage(PickStage):
        version = "p2"

    anew = Pipeline("names", "Names", (SplitStage, PickAnewStage, CountStage))
    assert anew.version != NAMES.version
    assert Pipeline("names", "Other", NAMES.stages).version == NAMES.version

    with pytest.raises(ValueError, match="names a stage twice"):
        Pipeline("twice", "Twice", (SplitStage, SplitStage))
    with pytest.raises(ValueError, match="named once"):
        Pipelines([NAMES, anew], store=store)

    async def test(client: Client) -> None:
        given = TextSchema(text="Ada")
        with pytest.raises(ValueError, match="none of the app's pipelines"):
            async with pipelines.run(anew, ("note", "note_6"), given):
                pass
        with pytest.raises(ValueError, match="no stage of names"):
            async with pipelines.run(NAMES, ("note", "note_6"), given) as run:
                await run.stage(PickAnewStage(), WordsSchema(words=["Ada"]))

    tests.with_app(test)


def test_a_version_follows_the_code_and_not_how_it_is_written(tmp_path: Path) -> None:
    def version(code: str, *settings: str) -> str:
        file = tmp_path / "stage.py"
        file.write_text(code)
        return code_version([str(file)], *settings)

    was = version("def run(x):\n    return x + 1\n")
    assert version("# as before\ndef run(x):\n    return (x + 1)\n") == was
    assert version("def run(x):\n    return x + 2\n") != was
    assert version("def run(x):\n    return x + 1\n", "model-b") != was
