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
from skelett.pipelines.pipeline_evaluation_model import PipelineEvaluationModel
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
                PipelineTrainingSignalModel.source == SignalSource.OUTCOME,
                PipelineTrainingSignalModel.kind == SignalKind.POSITIVE,
                PipelineOutputModel.key == output.key,
                PipelineOutputModel.value == literal(output.value, JSONB),
            )
            .limit(1)
        )
        if again is not None:
            return None
        signal = PipelineTrainingSignalModel(
            kind=SignalKind.POSITIVE,
            source=SignalSource.OUTCOME,
            record_kind=by[0],
            record_id=by[1],
            pipeline=input.pipeline,
            input_id=input.id,
            output_id=output.id,
            status=SignalStatus.LABELLED,
            resolved_at=ClockPort.now(),
        )
        self.add(signal)
        await self.flush()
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
