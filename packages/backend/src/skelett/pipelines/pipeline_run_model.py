import datetime
from typing import Any

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from skelett.database import BaseWithTimestamps, id_column
from skelett.pipelines.pipeline_enums import RunStatus, choice
from skelett.ports import ClockPort


class PipelineRunModel(BaseWithTimestamps):
    """One run of a pipeline's stages on an input, in the app's operation."""

    __tablename__ = "pipeline_runs"

    id: Mapped[str] = id_column("plrn")
    input_id: Mapped[str] = mapped_column(
        ForeignKey("pipeline_inputs.id"), nullable=False, index=True
    )
    # A hash of its stages' versions.
    version: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    status: Mapped[RunStatus] = mapped_column(
        choice(RunStatus, "pipeline_run_status"), nullable=False
    )
    started_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=ClockPort.now
    )
    finished_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    error: Mapped[str | None] = mapped_column(Text, nullable=True)


class PipelineStageRunModel(BaseWithTimestamps):
    """One stage in one run: its version, and the keys of what it was given and gave."""

    __tablename__ = "pipeline_stage_runs"
    __table_args__ = (UniqueConstraint("run_id", "stage"),)

    id: Mapped[str] = id_column("plsr")
    run_id: Mapped[str] = mapped_column(
        ForeignKey("pipeline_runs.id"), nullable=False, index=True
    )
    stage: Mapped[str] = mapped_column(String(100), nullable=False)
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    # A hash of the stage's code.
    version: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[RunStatus] = mapped_column(
        choice(RunStatus, "pipeline_stage_run_status"), nullable=False
    )
    input_key: Mapped[str] = mapped_column(String(200), nullable=False)
    output_key: Mapped[str | None] = mapped_column(String(200), nullable=True)
    started_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=ClockPort.now
    )
    finished_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    error: Mapped[str | None] = mapped_column(Text, nullable=True)


class PipelineOutputModel(BaseWithTimestamps):
    """One value a run gave, and where the app wrote it. A signal about that record
    finds the run through it."""

    __tablename__ = "pipeline_outputs"
    __table_args__ = (Index("ix_pipeline_outputs_record", "record_kind", "record_id"),)

    id: Mapped[str] = id_column("plou")
    run_id: Mapped[str] = mapped_column(
        ForeignKey("pipeline_runs.id"), nullable=False, index=True
    )
    # What the value is, as the pipeline names it, such as "order" or "mrn". A label
    # with the same key and value is about this output.
    key: Mapped[str] = mapped_column(String(200), nullable=False)
    # In the shape the pipeline declares for the key.
    value: Mapped[Any] = mapped_column(JSONB, nullable=False)
    # None when the app wrote it nowhere.
    record_kind: Mapped[str | None] = mapped_column(String(100), nullable=True)
    record_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    field: Mapped[str | None] = mapped_column(String(100), nullable=True)
