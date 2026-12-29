import datetime

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from skelett.database import BaseWithTimestamps, id_column
from skelett.pipelines.pipeline_enums import Split, choice


class PipelineRoundModel(BaseWithTimestamps):
    """One improvement round: the labels it is measured on, and the versions it
    started from and ended with."""

    __tablename__ = "pipeline_rounds"

    id: Mapped[str] = id_column("plrd")
    pipeline: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    # Its set: the labels made up to this moment and not withdrawn by then.
    labels_until: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    branch: Mapped[str | None] = mapped_column(String(200), nullable=True)
    base_version: Mapped[str] = mapped_column(String(64), nullable=False)
    # None while it is open.
    result_version: Mapped[str | None] = mapped_column(String(64), nullable=True)
    closed_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    note: Mapped[str | None] = mapped_column(Text, nullable=True)


class PipelineEvaluationModel(BaseWithTimestamps):
    """A replay of a pipeline's labelled inputs on one version of its stages, and
    how it came out."""

    __tablename__ = "pipeline_evaluations"
    __table_args__ = (
        Index("ix_pipeline_evaluations_latest", "pipeline", "created_at"),
    )

    id: Mapped[str] = id_column("plev")
    pipeline: Mapped[str] = mapped_column(String(100), nullable=False)
    version: Mapped[str] = mapped_column(String(64), nullable=False)
    stage_versions: Mapped[dict[str, str]] = mapped_column(JSONB, nullable=False)
    labels_until: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    split: Mapped[Split] = mapped_column(
        choice(Split, "pipeline_evaluation_split"), nullable=False
    )
    # Of its round; None for one made outside a round, such as after a deployment.
    round_id: Mapped[str | None] = mapped_column(
        ForeignKey("pipeline_rounds.id"), nullable=True, index=True
    )
    # The labelled inputs replayed.
    inputs: Mapped[int] = mapped_column(Integer, nullable=False)
    # Those whose output has everything their labels say it has.
    covered: Mapped[int] = mapped_column(Integer, nullable=False)
    # Those whose output has something a label says it has not.
    wrong: Mapped[int] = mapped_column(Integer, nullable=False)
    failed: Mapped[int] = mapped_column(Integer, nullable=False)
    # How many inputs each stage lost, by the stage's id.
    lost_by: Mapped[dict[str, int]] = mapped_column(JSONB, nullable=False)
    # Each input's result, in the object store.
    report_key: Mapped[str | None] = mapped_column(String(200), nullable=True)
