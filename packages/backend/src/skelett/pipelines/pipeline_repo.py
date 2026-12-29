import datetime
import hashlib

from pydantic import JsonValue
from sqlalchemy import func, literal, or_, select
from sqlalchemy.dialects.postgresql import JSONB, distinct_on, insert

from skelett.database import BaseRepo
from skelett.pipelines.pipeline_enums import (
    Author,
    InputOrigin,
    LabelStatus,
    RunStatus,
    SignalKind,
    SignalSource,
    SignalStatus,
    Split,
)
from skelett.pipelines.pipeline_evaluation_model import (
    PipelineEvaluationModel,
    PipelineRoundModel,
)
from skelett.pipelines.pipeline_input_model import PipelineInputModel
from skelett.pipelines.pipeline_label_model import (
    PipelineLabelModel,
    PipelineTrainingSignalModel,
)
from skelett.pipelines.pipeline_run_model import PipelineOutputModel, PipelineRunModel
from skelett.ports import ClockPort

# One input in five is held out.
_HOLDOUT_SHARE = 5

# A record, as a kind and an id, such as ("message", "mesg_V1StGXR8_Z").
Record = tuple[str, str]
# Where a pipeline met a record: the input the record is, or the input a run was given
# with the value of its output the app wrote to the record.
Trace = tuple[PipelineInputModel, PipelineOutputModel | None]


def split_of(pipeline: str, record: Record) -> Split:
    """The split an input is put in where the app says none: by a hash of what it
    is, so it is the same wherever it is asked."""
    digest = hashlib.sha256(f"{pipeline}:{record[0]}:{record[1]}".encode()).digest()
    held_out = int.from_bytes(digest[:8]) % _HOLDOUT_SHARE == 0
    return Split.HOLDOUT if held_out else Split.DEV


class PipelineRepo(BaseRepo):
    """What the database keeps of the pipelines' inputs, outputs and labels."""

    async def input(self, pipeline: str, record: Record) -> PipelineInputModel | None:
        return await self.session.scalar(
            select(PipelineInputModel).where(
                PipelineInputModel.pipeline == pipeline,
                PipelineInputModel.record_kind == record[0],
                PipelineInputModel.record_id == record[1],
            )
        )

    async def keep_input(
        self,
        pipeline: str,
        record: Record,
        content_key: str,
        *,
        origin: InputOrigin,
        split: Split | None = None,
    ) -> PipelineInputModel:
        """The record's input, made where there is none. One that is there stays as
        it is, its split too, also where two runs of it start at once."""
        await self.session.execute(
            insert(PipelineInputModel)
            .values(
                pipeline=pipeline,
                record_kind=record[0],
                record_id=record[1],
                origin=origin,
                split=split or split_of(pipeline, record),
                content_key=content_key,
            )
            .on_conflict_do_nothing()
        )
        kept = await self.input(pipeline, record)
        assert kept is not None
        return kept

    async def written(
        self,
        run_id: str,
        key: str,
        value: JsonValue,
        record: Record,
        field: str | None = None,
    ) -> PipelineOutputModel:
        """Says where the app wrote a value its run gave, in the transaction that
        writes it: what happens to that record later finds the run by it."""
        output = await self.session.scalar(
            select(PipelineOutputModel)
            .where(
                PipelineOutputModel.run_id == run_id,
                PipelineOutputModel.key == key,
                PipelineOutputModel.value == literal(value, JSONB),
                PipelineOutputModel.record_kind.is_(None),
            )
            .limit(1)
        )
        if output is None:
            output = PipelineOutputModel(run_id=run_id, key=key, value=value)
            self.add(output)
        output.record_kind, output.record_id = record
        output.field = field
        await self.flush()
        return output

    async def label(
        self,
        input: PipelineInputModel,
        key: str,
        value: JsonValue,
        *,
        holds: bool,
        author: Author,
        account_id: str | None = None,
        signal_id: str | None = None,
        note: str | None = None,
    ) -> PipelineLabelModel:
        """Says one thing of the input's output: that it has the value, or has not.
        What was said of the value before is withdrawn, so the last word on it is the
        one that stands. An input nobody had labelled is partly labelled from then
        on."""
        said = await self.session.scalars(
            select(PipelineLabelModel).where(
                PipelineLabelModel.input_id == input.id,
                PipelineLabelModel.key == key,
                PipelineLabelModel.value == literal(value, JSONB),
                PipelineLabelModel.withdrawn_at.is_(None),
            )
        )
        for before in said:
            await self.withdraw(before)
        label = PipelineLabelModel(
            input_id=input.id,
            key=key,
            value=value,
            holds=holds,
            author=author,
            account_id=account_id,
            signal_id=signal_id,
            note=note,
        )
        self.add(label)
        if input.label_status is None:
            input.label_status = LabelStatus.PARTIAL
        await self.flush()
        return label

    async def settle(self, input: PipelineInputModel, status: LabelStatus) -> None:
        """Says how much the input's labels say of its output."""
        input.label_status = status
        await self.flush()

    async def withdraw(self, label: PipelineLabelModel) -> None:
        """Takes a label back. It stays in every set of labels made before now."""
        label.withdrawn_at = ClockPort.now()
        await self.flush()

    async def labels(
        self, input_id: str, until: datetime.datetime | None = None
    ) -> list[PipelineLabelModel]:
        """The input's labels as they stood at the moment, or stand now: those made
        by then and not withdrawn by then, in the order they were made."""
        at = until or ClockPort.now()
        found = await self.session.scalars(
            select(PipelineLabelModel)
            .where(
                PipelineLabelModel.input_id == input_id,
                PipelineLabelModel.created_at <= at,
                or_(
                    PipelineLabelModel.withdrawn_at.is_(None),
                    PipelineLabelModel.withdrawn_at > at,
                ),
            )
            .order_by(PipelineLabelModel.created_at, PipelineLabelModel.id)
        )
        return list(found)

    async def report(
        self,
        record: Record,
        kind: SignalKind,
        *,
        text: str,
        account_id: str | None = None,
    ) -> PipelineTrainingSignalModel:
        """Keeps what a person said of a record: that something is missing there, or
        wrong, or right. It names no pipeline, and is open until it is worked off."""
        signal = PipelineTrainingSignalModel(
            kind=kind,
            source=SignalSource.REPORT,
            record_kind=record[0],
            record_id=record[1],
            text=text,
            account_id=account_id,
            status=SignalStatus.OPEN,
        )
        self.add(signal)
        await self.flush()
        return signal

    async def signals(
        self, source: SignalSource | None = None
    ) -> list[PipelineTrainingSignalModel]:
        """The training signals, the latest first: all of them, or those of one
        source."""
        query = select(PipelineTrainingSignalModel).order_by(
            PipelineTrainingSignalModel.created_at.desc(),
            PipelineTrainingSignalModel.id.desc(),
        )
        if source is not None:
            query = query.where(PipelineTrainingSignalModel.source == source)
        return list(await self.session.scalars(query))

    async def traces(self, record: Record) -> list[Trace]:
        """Where the pipelines met the record, which is where a signal about it may
        belong: the inputs the record is, and the values the app wrote to it, each
        with the input its run was given and once however often it was given."""
        inputs = await self.session.scalars(
            select(PipelineInputModel)
            .where(
                PipelineInputModel.record_kind == record[0],
                PipelineInputModel.record_id == record[1],
            )
            .order_by(PipelineInputModel.pipeline)
        )
        written = await self.session.execute(
            select(PipelineInputModel, PipelineOutputModel)
            .join(PipelineRunModel, PipelineRunModel.input_id == PipelineInputModel.id)
            .join(
                PipelineOutputModel, PipelineOutputModel.run_id == PipelineRunModel.id
            )
            .where(
                PipelineOutputModel.record_kind == record[0],
                PipelineOutputModel.record_id == record[1],
            )
            .ext(
                distinct_on(
                    PipelineInputModel.id,
                    PipelineOutputModel.key,
                    PipelineOutputModel.value,
                )
            )
            # Of an input's runs that gave the value, the latest.
            .order_by(
                PipelineInputModel.id,
                PipelineOutputModel.key,
                PipelineOutputModel.value,
                PipelineRunModel.started_at.desc(),
                PipelineOutputModel.id.desc(),
            )
        )
        return [
            *((input, None) for input in inputs),
            *((input, output) for input, output in written),
        ]

    async def route(
        self,
        signal: PipelineTrainingSignalModel,
        input: PipelineInputModel,
        output: PipelineOutputModel | None = None,
    ) -> None:
        """Says which pipeline's input an open signal is about, and which value of
        its output where it is about one. The pipeline counts it from then on."""
        _open(signal)
        if output is not None:
            run = await self.session.get_one(PipelineRunModel, output.run_id)
            if run.input_id != input.id:
                raise ValueError("The output is of another input's run")
        signal.pipeline = input.pipeline
        signal.input_id = input.id
        signal.output_id = output.id if output else None
        await self.flush()

    async def labelled(self, signal: PipelineTrainingSignalModel) -> None:
        """Ends an open signal in labels: those its input was given since the signal
        was made, which are its labels from now on. A signal no label was made of
        yet stays open."""
        _open(signal)
        if signal.input_id is None:
            raise ValueError("The signal names no input yet")
        made = [
            label
            for label in await self.labels(signal.input_id)
            if label.signal_id == signal.id
            or (label.signal_id is None and label.created_at >= signal.created_at)
        ]
        if not made:
            raise ValueError("No label was made of the signal yet")
        for label in made:
            label.signal_id = signal.id
        signal.status = SignalStatus.LABELLED
        signal.resolved_at = ClockPort.now()
        await self.flush()

    async def dismiss(self, signal: PipelineTrainingSignalModel, reason: str) -> None:
        """Ends an open signal without a label, for a reason its reporter reads."""
        _open(signal)
        if not reason.strip():
            raise ValueError("A signal is dismissed for a reason")
        signal.status = SignalStatus.DISMISSED
        signal.resolution = reason.strip()
        signal.resolved_at = ClockPort.now()
        await self.flush()

    async def confirmed(
        self, input: PipelineInputModel, output: PipelineOutputModel, by: Record
    ) -> PipelineTrainingSignalModel | None:
        """Says that a value a run gave turned out right: something succeeded that
        depends on it, such as a border crossed with the reference a mail gave, and
        the record names what succeeded. It is a positive signal by outcome, which
        ends at once in a label that the value holds; where someone labelled the
        value already, their word stands and the signal has no label. A value of an
        input is confirmed once, whichever of its runs gave it: said again, nothing
        is added and none is given."""
        signal = await self._ended(
            input, output, by, SignalSource.OUTCOME, SignalKind.POSITIVE
        )
        if signal is None:
            return None
        said = any(
            label.key == output.key and label.value == output.value
            for label in await self.labels(input.id)
        )
        if not said:
            await self.label(
                input,
                output.key,
                output.value,
                holds=True,
                author=Author.OUTCOME,
                signal_id=signal.id,
            )
        return signal

    async def acted(
        self,
        input: PipelineInputModel,
        output: PipelineOutputModel,
        by: Record,
        *,
        kept: bool,
        account_id: str | None = None,
    ) -> PipelineTrainingSignalModel | None:
        """Says what a person did, in their work, with a value a run gave: kept it,
        which says it was right, or changed it, which says it was wrong. The record
        names where they did, such as the order they accepted. It is a signal by
        action, which ends at once in the person's label that the value holds, or
        does not, in place of what was said of the value before. What was done with
        a value of an input counts once, whichever of its runs gave it: said again,
        nothing is added and none is given."""
        signal = await self._ended(
            input,
            output,
            by,
            SignalSource.ACTION,
            SignalKind.POSITIVE if kept else SignalKind.WRONG,
            account_id,
        )
        if signal is None:
            return None
        await self.label(
            input,
            output.key,
            output.value,
            holds=kept,
            author=Author.PERSON,
            account_id=account_id,
            signal_id=signal.id,
        )
        return signal

    async def _ended(
        self,
        input: PipelineInputModel,
        output: PipelineOutputModel,
        by: Record,
        source: SignalSource,
        kind: SignalKind,
        account_id: str | None = None,
    ) -> PipelineTrainingSignalModel | None:
        """A signal about a value a run of the input gave that needs nobody to work
        it off, so it is ended as it is made. None where the source said something
        of that value of the input before."""
        run = await self.session.get_one(PipelineRunModel, output.run_id)
        if run.input_id != input.id:
            raise ValueError("The output is of another input's run")
        again = await self.session.scalar(
            select(PipelineTrainingSignalModel.id)
            .join(
                PipelineOutputModel,
                PipelineOutputModel.id == PipelineTrainingSignalModel.output_id,
            )
            .where(
                PipelineTrainingSignalModel.input_id == input.id,
                PipelineTrainingSignalModel.source == source,
                PipelineOutputModel.key == output.key,
                PipelineOutputModel.value == literal(output.value, JSONB),
            )
            .limit(1)
        )
        if again is not None:
            return None
        signal = PipelineTrainingSignalModel(
            kind=kind,
            source=source,
            record_kind=by[0],
            record_id=by[1],
            account_id=account_id,
            pipeline=input.pipeline,
            input_id=input.id,
            output_id=output.id,
            status=SignalStatus.LABELLED,
            resolved_at=ClockPort.now(),
        )
        self.add(signal)
        await self.flush()
        return signal

    async def open_round(
        self,
        pipeline: str,
        base_version: str,
        *,
        branch: str | None = None,
        note: str | None = None,
    ) -> PipelineRoundModel:
        """Opens an improvement round of the pipeline, on the version of its stages
        it starts from. Its set is the labels as they stand at this moment. A
        pipeline has one round open at a time."""
        if await self.round(pipeline) is not None:
            raise ValueError(f"A round of {pipeline} is open already")
        round = PipelineRoundModel(
            pipeline=pipeline,
            labels_until=ClockPort.now(),
            branch=branch,
            base_version=base_version,
            note=note,
        )
        self.add(round)
        await self.flush()
        return round

    async def close_round(
        self, round: PipelineRoundModel, result_version: str, note: str | None = None
    ) -> None:
        """Ends an open round with the version of the stages it came to, which is
        the one it started from where nothing it tried was kept."""
        if round.closed_at is not None:
            raise ValueError("The round is closed already")
        round.result_version = result_version
        round.closed_at = ClockPort.now()
        if note is not None:
            round.note = note
        await self.flush()

    async def round(self, pipeline: str) -> PipelineRoundModel | None:
        """The pipeline's open round, if it has one."""
        return await self.session.scalar(
            select(PipelineRoundModel).where(
                PipelineRoundModel.pipeline == pipeline,
                PipelineRoundModel.closed_at.is_(None),
            )
        )

    async def rounds(self) -> dict[str, list[PipelineRoundModel]]:
        """Each pipeline's rounds, the latest first."""
        found = await self.session.scalars(
            select(PipelineRoundModel).order_by(
                PipelineRoundModel.labels_until.desc(), PipelineRoundModel.id.desc()
            )
        )
        rounds: dict[str, list[PipelineRoundModel]] = {}
        for round in found:
            rounds.setdefault(round.pipeline, []).append(round)
        return rounds

    async def round_evaluations(self) -> dict[str, list[PipelineEvaluationModel]]:
        """The evaluations made in each round, by the round's id, in the order they
        were made."""
        found = await self.session.scalars(
            select(PipelineEvaluationModel)
            .where(PipelineEvaluationModel.round_id.is_not(None))
            .order_by(PipelineEvaluationModel.created_at, PipelineEvaluationModel.id)
        )
        made: dict[str, list[PipelineEvaluationModel]] = {}
        for evaluation in found:
            if evaluation.round_id is not None:
                made.setdefault(evaluation.round_id, []).append(evaluation)
        return made

    async def changed_since(
        self, pipeline: str, moment: datetime.datetime
    ) -> set[Record]:
        """The pipeline's inputs whose labels no longer stand as they stood at the
        moment, by the record each is: those made, settled or given something else
        since, and those with a label made or withdrawn since. An evaluation in a
        round leaves them out, so every one of the round measures on the set it
        began with."""
        relabelled = (
            select(PipelineLabelModel.input_id)
            .where(
                or_(
                    PipelineLabelModel.created_at > moment,
                    PipelineLabelModel.withdrawn_at > moment,
                )
            )
            .scalar_subquery()
        )
        rows = await self.session.execute(
            select(PipelineInputModel.record_kind, PipelineInputModel.record_id).where(
                PipelineInputModel.pipeline == pipeline,
                or_(
                    PipelineInputModel.updated_at > moment,
                    PipelineInputModel.id.in_(relabelled),
                ),
            )
        )
        return {(kind, id) for kind, id in rows}

    async def signals_since(
        self, pipeline: str, moment: datetime.datetime | None
    ) -> int:
        """How many signals said to be about the pipeline, and not dismissed, were
        made since the moment: what there is to learn from that it has not been
        improved on yet. All of them where no moment is given."""
        query = (
            select(func.count())
            .select_from(PipelineTrainingSignalModel)
            .where(
                PipelineTrainingSignalModel.pipeline == pipeline,
                PipelineTrainingSignalModel.status != SignalStatus.DISMISSED,
            )
        )
        if moment is not None:
            query = query.where(PipelineTrainingSignalModel.created_at > moment)
        return await self.session.scalar(query) or 0

    async def signalled_inputs(self) -> dict[str, dict[SignalKind, int]]:
        """How many of the inputs each pipeline was run on have a signal of each
        kind that was not dismissed: an input with several of a kind is one, and
        one that was only labelled, as an imported one is, is none, so each count
        is a share of run_inputs."""
        rows = await self.session.execute(
            select(
                PipelineTrainingSignalModel.pipeline,
                PipelineTrainingSignalModel.kind,
                func.count(PipelineTrainingSignalModel.input_id.distinct()),
            )
            .where(
                PipelineTrainingSignalModel.pipeline.is_not(None),
                PipelineTrainingSignalModel.status != SignalStatus.DISMISSED,
                PipelineTrainingSignalModel.input_id.in_(
                    select(PipelineRunModel.input_id)
                ),
            )
            .group_by(
                PipelineTrainingSignalModel.pipeline, PipelineTrainingSignalModel.kind
            )
        )
        counts: dict[str, dict[SignalKind, int]] = {}
        for pipeline, kind, count in rows:
            if pipeline is not None:
                counts.setdefault(pipeline, {})[kind] = count
        return counts

    async def run_inputs(self) -> dict[str, int]:
        """How many inputs of each pipeline it was run on, in the app's operation:
        one that was only labelled, as an imported one is, is none of them."""
        rows = await self.session.execute(
            select(
                PipelineInputModel.pipeline,
                func.count(PipelineRunModel.input_id.distinct()),
            )
            .join(
                PipelineInputModel, PipelineInputModel.id == PipelineRunModel.input_id
            )
            .group_by(PipelineInputModel.pipeline)
        )
        return {pipeline: count for pipeline, count in rows}

    async def signal_counts(
        self,
    ) -> dict[str, dict[tuple[SignalKind, SignalStatus], int]]:
        """How many signals each pipeline was given, by their kind and status. One
        that names no pipeline yet is counted for none."""
        rows = await self.session.execute(
            select(
                PipelineTrainingSignalModel.pipeline,
                PipelineTrainingSignalModel.kind,
                PipelineTrainingSignalModel.status,
                func.count(),
            )
            .where(PipelineTrainingSignalModel.pipeline.is_not(None))
            .group_by(
                PipelineTrainingSignalModel.pipeline,
                PipelineTrainingSignalModel.kind,
                PipelineTrainingSignalModel.status,
            )
        )
        counts: dict[str, dict[tuple[SignalKind, SignalStatus], int]] = {}
        for pipeline, kind, status, count in rows:
            if pipeline is not None:
                counts.setdefault(pipeline, {})[kind, status] = count
        return counts

    async def input_counts(self) -> dict[str, dict[LabelStatus | None, int]]:
        """How many inputs each pipeline has, by how far they are labelled."""
        rows = await self.session.execute(
            select(
                PipelineInputModel.pipeline,
                PipelineInputModel.label_status,
                func.count(),
            ).group_by(PipelineInputModel.pipeline, PipelineInputModel.label_status)
        )
        counts: dict[str, dict[LabelStatus | None, int]] = {}
        for pipeline, status, count in rows:
            counts.setdefault(pipeline, {})[status] = count
        return counts

    async def run_counts(
        self,
    ) -> dict[str, list[tuple[str, RunStatus, int, datetime.datetime]]]:
        """Each pipeline's runs, as (version, status, how many, the last one's
        start)."""
        rows = await self.session.execute(
            select(
                PipelineInputModel.pipeline,
                PipelineRunModel.version,
                PipelineRunModel.status,
                func.count(),
                func.max(PipelineRunModel.started_at),
            )
            .join(
                PipelineInputModel, PipelineInputModel.id == PipelineRunModel.input_id
            )
            .group_by(
                PipelineInputModel.pipeline,
                PipelineRunModel.version,
                PipelineRunModel.status,
            )
        )
        counts: dict[str, list[tuple[str, RunStatus, int, datetime.datetime]]] = {}
        for pipeline, version, status, count, last in rows:
            counts.setdefault(pipeline, []).append((version, status, count, last))
        return counts

    async def latest_evaluations(self) -> dict[str, list[PipelineEvaluationModel]]:
        """Each pipeline's latest evaluation of each split, the dev split's first."""
        found = await self.session.scalars(
            select(PipelineEvaluationModel)
            .ext(
                distinct_on(
                    PipelineEvaluationModel.pipeline, PipelineEvaluationModel.split
                )
            )
            .order_by(
                PipelineEvaluationModel.pipeline,
                PipelineEvaluationModel.split,
                PipelineEvaluationModel.created_at.desc(),
                PipelineEvaluationModel.id.desc(),
            )
        )
        latest: dict[str, list[PipelineEvaluationModel]] = {}
        for evaluation in found:
            latest.setdefault(evaluation.pipeline, []).append(evaluation)
        return latest


def _open(signal: PipelineTrainingSignalModel) -> None:
    if signal.status != SignalStatus.OPEN:
        raise ValueError(f"The signal is {signal.status} already")
