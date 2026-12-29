import datetime
from typing import Any

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from skelett.database import BaseWithTimestamps, id_column
from skelett.pipelines.pipeline_enums import (
    Author,
    SignalKind,
    SignalSource,
    SignalStatus,
    choice,
)


class PipelineTrainingSignalModel(BaseWithTimestamps):
    """Evidence that a pipeline's output was right or wrong. A person's report names
    a record and no pipeline; working it off names the pipeline, the input and the
    output, and ends in labels or in a reason why not."""

    __tablename__ = "pipeline_training_signals"
    __table_args__ = (
        Index("ix_pipeline_training_signals_pipeline", "pipeline", "status"),
        Index("ix_pipeline_training_signals_record", "record_kind", "record_id"),
    )

    id: Mapped[str] = id_column("plsg")
    kind: Mapped[SignalKind] = mapped_column(
        choice(SignalKind, "pipeline_training_signal_kind"), nullable=False
    )
    source: Mapped[SignalSource] = mapped_column(
        choice(SignalSource, "pipeline_training_signal_source"), nullable=False
    )
    # The record it is about, such as an order, a tour or a mail.
    record_kind: Mapped[str] = mapped_column(String(100), nullable=False)
    record_id: Mapped[str] = mapped_column(String(100), nullable=False)
    # What the person wrote.
    text: Mapped[str | None] = mapped_column(Text, nullable=True)
    account_id: Mapped[str | None] = mapped_column(
        ForeignKey("accounts.id"), nullable=True
    )
    pipeline: Mapped[str | None] = mapped_column(String(100), nullable=True)
    input_id: Mapped[str | None] = mapped_column(
        ForeignKey("pipeline_inputs.id"), nullable=True, index=True
    )
    output_id: Mapped[str | None] = mapped_column(
        ForeignKey("pipeline_outputs.id"), nullable=True
    )
    status: Mapped[SignalStatus] = mapped_column(
        choice(SignalStatus, "pipeline_training_signal_status"),
        nullable=False,
        default=SignalStatus.OPEN,
    )
    # Why it was dismissed, which its reporter reads.
    resolution: Mapped[str | None] = mapped_column(Text, nullable=True)
    resolved_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class PipelineLabelModel(BaseWithTimestamps):
    """One thing that is true of an input's output: it has this value, or does not.
    Withdrawn, never deleted, so the labels up to a moment stay the same set."""

    __tablename__ = "pipeline_labels"

    id: Mapped[str] = id_column("pllb")
    input_id: Mapped[str] = mapped_column(
        ForeignKey("pipeline_inputs.id"), nullable=False, index=True
    )
    key: Mapped[str] = mapped_column(String(200), nullable=False)
    value: Mapped[Any] = mapped_column(JSONB, nullable=False)
    holds: Mapped[bool] = mapped_column(Boolean, nullable=False)
    author: Mapped[Author] = mapped_column(
        choice(Author, "pipeline_label_author"), nullable=False
    )
    account_id: Mapped[str | None] = mapped_column(
        ForeignKey("accounts.id"), nullable=True
    )
    signal_id: Mapped[str | None] = mapped_column(
        ForeignKey("pipeline_training_signals.id"), nullable=True, index=True
    )
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    withdrawn_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
