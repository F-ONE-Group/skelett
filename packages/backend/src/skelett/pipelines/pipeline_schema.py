"""What an app's pages read of its pipelines."""

import datetime

from skelett.api import ApiSchema
from skelett.pipelines.pipeline_enums import Split


class PipelineStageSchema(ApiSchema):
    id: str
    # As the code is now.
    version: str


class PipelineEvaluationSchema(ApiSchema):
    """How a replay of a pipeline's labelled inputs came out on one version of its
    stages."""

    version: str
    split: Split
    # Its set: the labels made up to this moment and not withdrawn by then.
    labels_until: datetime.datetime
    evaluated_at: datetime.datetime
    inputs: int
    # Those whose output had everything their labels say it has.
    covered: int
    # Those whose output had something a label says it has not.
    wrong: int
    failed: int
    # How many inputs each stage lost, by the stage's id.
    lost_by: dict[str, int]


class PipelineSummarySchema(ApiSchema):
    """A pipeline as the code declares it, with what the database counts of it."""

    id: str
    label: str
    # A hash of its stages' versions, as the code is now.
    version: str
    stages: list[PipelineStageSchema]
    # The things it was given, each once however often it was run.
    inputs: int
    # Of them, by how much their labels say of their output: true but maybe not
    # all, the whole output, and those no one can tell. The rest have no label.
    partial: int
    complete: int
    undecidable: int
    runs: int
    failed_runs: int
    # The runs of the stages as they are now.
    current_runs: int
    last_run_at: datetime.datetime | None
    # The latest evaluation of each split, the dev split's first.
    evaluations: list[PipelineEvaluationSchema]
