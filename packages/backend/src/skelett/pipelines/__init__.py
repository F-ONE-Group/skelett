"""An app's trainable pipelines: how one is declared in code, as stages, and what the
database keeps of them. A pipeline is given an input, such as a mail, and a run of its
stages gives an output; people and what happens afterwards say what of the output was
right, as training signals and labels; and an evaluation measures a version of the
stages against the labels, in an improvement round or outside one. What a stage was
given and gave is kept in an object store the app passes in, and the database holds
its key."""

from skelett.pipelines.payload_store import PayloadStore
from skelett.pipelines.pipeline import Pipeline, Stage, code_version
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
from skelett.pipelines.pipeline_repo import PipelineRepo, Record, Trace, split_of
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
    PipelineTrainingSignalSchema,
)
from skelett.pipelines.pipelines import PipelineRun, Pipelines

__all__ = [
    "Author",
    "InputOrigin",
    "LabelStatus",
    "PayloadStore",
    "Pipeline",
    "PipelineEvaluationModel",
    "PipelineEvaluationSchema",
    "PipelineInputModel",
    "PipelineLabelModel",
    "PipelineOutputModel",
    "PipelineRepo",
    "PipelineRoundModel",
    "PipelineRoundSchema",
    "PipelineRun",
    "PipelineRunModel",
    "PipelineStageRunModel",
    "PipelineStageSchema",
    "PipelineSummarySchema",
    "PipelineTrainingSignalModel",
    "PipelineTrainingSignalSchema",
    "Pipelines",
    "Record",
    "RunStatus",
    "SignalKind",
    "SignalSource",
    "SignalStatus",
    "Split",
    "Stage",
    "Trace",
    "code_version",
    "split_of",
]
