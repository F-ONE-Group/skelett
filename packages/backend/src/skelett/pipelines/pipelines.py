import datetime
from collections.abc import AsyncGenerator, Sequence
from contextlib import asynccontextmanager
from dataclasses import dataclass, field

from pydantic import BaseModel, JsonValue

from skelett.database import generate_id
from skelett.pipelines.payload_store import PayloadStore, key_of, payload_of
from skelett.pipelines.pipeline import In, Out, Pipeline, Stage
from skelett.pipelines.pipeline_enums import (
    InputOrigin,
    LabelStatus,
    RunStatus,
    SignalKind,
    SignalStatus,
    Split,
)
from skelett.pipelines.pipeline_evaluation_model import PipelineEvaluationModel
from skelett.pipelines.pipeline_input_model import PipelineInputModel
from skelett.pipelines.pipeline_repo import PipelineRepo, Record
from skelett.pipelines.pipeline_run_model import (
    PipelineOutputModel,
    PipelineRunModel,
    PipelineStageRunModel,
)
from skelett.pipelines.pipeline_schema import (
    PipelineEvaluationSchema,
    PipelineRoundSchema,
    PipelineStageSchema,
    PipelineSummarySchema,
)
from skelett.ports import ClockPort


def _evaluation(evaluation: PipelineEvaluationModel) -> PipelineEvaluationSchema:
    return PipelineEvaluationSchema(
        version=evaluation.version,
        split=evaluation.split,
        labels_until=evaluation.labels_until,
        evaluated_at=evaluation.created_at,
        inputs=evaluation.inputs,
        covered=evaluation.covered,
        wrong=evaluation.wrong,
        failed=evaluation.failed,
        lost_by=evaluation.lost_by,
    )


@dataclass
class PipelineRun:
    """A run as it goes: the stages it ran and the values it gave, which are stored
    as it ends."""

    id: str
    pipeline: Pipeline
    pipelines: "Pipelines"
    stages: list[PipelineStageRunModel] = field(
        default_factory=list[PipelineStageRunModel]
    )
    outputs: list[PipelineOutputModel] = field(
        default_factory=list[PipelineOutputModel]
    )

    async def stage(self, stage: Stage[In, Out], input: In) -> Out:
        """Runs the stage, and keeps what it was given and what it gave. A stage
        that fails is kept as failed, and its error goes on to the caller."""
        if type(stage) not in self.pipeline.stages:
            raise ValueError(f"{stage.id} is no stage of {self.pipeline.id}")
        ran = PipelineStageRunModel(
            run_id=self.id,
            stage=stage.id,
            position=len(self.stages),
            version=stage.version,
            status=RunStatus.FAILED,
            input_key=await self.pipelines.keep_payload(input),
            started_at=ClockPort.now(),
        )
        self.stages.append(ran)
        try:
            output = await stage.run(input)
        except Exception as error:
            ran.error = str(error) or type(error).__name__
            raise
        finally:
            ran.finished_at = ClockPort.now()
        ran.output_key = await self.pipelines.keep_payload(output)
        ran.status = RunStatus.SUCCEEDED
        return output

    def gives(self, key: str, value: JsonValue) -> None:
        """Says one value of the run's output, as its labels will name it: the key
        says what the value is, such as "order", and a label with the same key and
        value is about it."""
        self.outputs.append(PipelineOutputModel(run_id=self.id, key=key, value=value))


class Pipelines:
    """An app's pipelines and where their payloads are kept. An app makes one:

        pipelines = Pipelines([MATCHING], store=object_store)

        async with pipelines.run(MATCHING, ("message", id), content) as run:
            features = await run.stage(ExtractorStage(model), content)
            match = await run.stage(ResolverStage(), features)
            for order_id in match.order_ids:
                run.gives("order", order_id)

    The run is stored as it ends, in a transaction of its own and with its id, which
    the app keeps beside what it made of the run: its input, made where the record
    had none, each stage with its version and the keys of what it was given and
    gave, and the values it gave. A run a stage failed is stored as failed."""

    def __init__(
        self,
        pipelines: Sequence[Pipeline],
        *,
        store: PayloadStore,
        prefix: str = "pipelines",
    ) -> None:
        ids = [pipeline.id for pipeline in pipelines]
        twice = sorted({pipeline for pipeline in ids if ids.count(pipeline) > 1})
        if twice:
            raise ValueError(f"A pipeline is named once: {twice}")
        self.pipelines = {pipeline.id: pipeline for pipeline in pipelines}
        self.store = store
        self.prefix = prefix

    async def keep_payload(self, payload: BaseModel) -> str:
        """Keeps the schema's content in the store, and gives its key."""
        content = payload_of(payload)
        key = key_of(self.prefix, content)
        await self.store.put(key, content)
        return key

    async def keep_input(
        self,
        repo: PipelineRepo,
        pipeline: Pipeline,
        record: Record,
        input: BaseModel,
        *,
        origin: InputOrigin,
        split: Split | None = None,
    ) -> PipelineInputModel:
        """The record's input, made where there is none, in the caller's
        transaction: for one that is labelled before it is run, as an imported one
        is. An app that drew its splits before says which the input is in."""
        return await repo.keep_input(
            pipeline.id,
            record,
            await self.keep_payload(input),
            origin=origin,
            split=split,
        )

    async def summaries(self) -> list[PipelineSummarySchema]:
        """The app's pipelines as the code declares them, in that order, each with
        what the database counts of it: for the page that shows how they stand."""
        async with PipelineRepo.open() as repo:
            inputs = await repo.input_counts()
            runs = await repo.run_counts()
            evaluations = await repo.latest_evaluations()
            signals = await repo.signal_counts()
            signalled = await repo.signalled_inputs()
            ran_on = await repo.run_inputs()
            rounds = await repo.rounds()
            in_rounds = await repo.round_evaluations()
            since = {
                pipeline: await repo.signals_since(
                    pipeline,
                    rounds[pipeline][0].labels_until if rounds.get(pipeline) else None,
                )
                for pipeline in self.pipelines
            }
        found: list[PipelineSummarySchema] = []
        for pipeline in self.pipelines.values():
            given = inputs.get(pipeline.id, {})
            ran = runs.get(pipeline.id, [])
            said = signals.get(pipeline.id, {})
            about = signalled.get(pipeline.id, {})
            stands = {
                kind: sum(
                    count
                    for (of, status), count in said.items()
                    if of == kind and status != SignalStatus.DISMISSED
                )
                for kind in SignalKind
            }
            found.append(
                PipelineSummarySchema(
                    id=pipeline.id,
                    label=pipeline.label,
                    version=pipeline.version,
                    stages=[
                        PipelineStageSchema(id=stage.id, version=stage.version)
                        for stage in pipeline.stages
                    ],
                    inputs=sum(given.values()),
                    partial=given.get(LabelStatus.PARTIAL, 0),
                    complete=given.get(LabelStatus.COMPLETE, 0),
                    undecidable=given.get(LabelStatus.UNDECIDABLE, 0),
                    runs=sum(count for _, _, count, _ in ran),
                    failed_runs=sum(
                        count
                        for _, status, count, _ in ran
                        if status == RunStatus.FAILED
                    ),
                    current_runs=sum(
                        count
                        for version, _, count, _ in ran
                        if version == pipeline.version
                    ),
                    last_run_at=max((last for _, _, _, last in ran), default=None),
                    open_signals=sum(
                        count
                        for (_, status), count in said.items()
                        if status == SignalStatus.OPEN
                    ),
                    positive_signals=stands[SignalKind.POSITIVE],
                    missing_signals=stands[SignalKind.MISSING],
                    wrong_signals=stands[SignalKind.WRONG],
                    run_inputs=ran_on.get(pipeline.id, 0),
                    positive_inputs=about.get(SignalKind.POSITIVE, 0),
                    missing_inputs=about.get(SignalKind.MISSING, 0),
                    wrong_inputs=about.get(SignalKind.WRONG, 0),
                    signals_since_round=since[pipeline.id],
                    evaluations=[
                        _evaluation(evaluation)
                        for evaluation in evaluations.get(pipeline.id, [])
                    ],
                    rounds=[
                        PipelineRoundSchema(
                            id=round.id,
                            opened_at=round.labels_until,
                            branch=round.branch,
                            base_version=round.base_version,
                            result_version=round.result_version,
                            closed_at=round.closed_at,
                            note=round.note,
                            evaluations=[
                                _evaluation(evaluation)
                                for evaluation in in_rounds.get(round.id, [])
                            ],
                        )
                        for round in rounds.get(pipeline.id, [])
                    ],
                )
            )
        return found

    @asynccontextmanager
    async def run(
        self,
        pipeline: Pipeline,
        record: Record,
        input: BaseModel,
        *,
        split: Split | None = None,
    ) -> AsyncGenerator[PipelineRun]:
        if self.pipelines.get(pipeline.id) is not pipeline:
            raise ValueError(f"{pipeline.id} is none of the app's pipelines")
        run = PipelineRun(generate_id("plrn"), pipeline, self)
        started_at = ClockPort.now()
        try:
            yield run
        except Exception as error:
            await self._store(run, record, input, split, started_at, error)
            raise
        await self._store(run, record, input, split, started_at, None)

    async def _store(
        self,
        run: PipelineRun,
        record: Record,
        input: BaseModel,
        split: Split | None,
        started_at: datetime.datetime,
        failed: Exception | None,
    ) -> None:
        async with PipelineRepo.open() as repo:
            kept = await self.keep_input(
                repo, run.pipeline, record, input, origin=InputOrigin.LIVE, split=split
            )
            repo.add(
                PipelineRunModel(
                    id=run.id,
                    input_id=kept.id,
                    version=run.pipeline.version,
                    status=RunStatus.FAILED if failed else RunStatus.SUCCEEDED,
                    started_at=started_at,
                    finished_at=ClockPort.now(),
                    error=(str(failed) or type(failed).__name__) if failed else None,
                )
            )
            # The run's row first: its stages and values name it.
            await repo.flush()
            for row in (*run.stages, *run.outputs):
                repo.add(row)
            await repo.commit()
