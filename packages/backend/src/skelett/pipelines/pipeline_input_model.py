from sqlalchemy import String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from skelett.database import BaseWithTimestamps, id_column
from skelett.pipelines.pipeline_enums import InputOrigin, LabelStatus, Split, choice


class PipelineInputModel(BaseWithTimestamps):
    """One thing a pipeline is given, such as a mail: one row however often it is
    run, so its labels hold for every run."""

    __tablename__ = "pipeline_inputs"
    __table_args__ = (UniqueConstraint("pipeline", "record_kind", "record_id"),)

    id: Mapped[str] = id_column("plin")
    pipeline: Mapped[str] = mapped_column(String(100), nullable=False)
    # The record it is: the app's, such as a message, or as its source names an
    # imported one.
    record_kind: Mapped[str] = mapped_column(String(100), nullable=False)
    record_id: Mapped[str] = mapped_column(String(100), nullable=False)
    origin: Mapped[InputOrigin] = mapped_column(
        choice(InputOrigin, "pipeline_input_origin"), nullable=False
    )
    split: Mapped[Split] = mapped_column(
        choice(Split, "pipeline_split"), nullable=False
    )
    # What it is given, as the first run of it read it.
    content_key: Mapped[str] = mapped_column(String(200), nullable=False)
    # None while nobody has labelled it. Complete with no label says its output is
    # nothing.
    label_status: Mapped[LabelStatus | None] = mapped_column(
        choice(LabelStatus, "pipeline_label_status"), nullable=True
    )
