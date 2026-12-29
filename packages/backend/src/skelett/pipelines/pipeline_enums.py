"""The words the pipelines' tables are written in, and how a column holds one."""

import enum

from sqlalchemy import Enum

from skelett.database import enum_values


class InputOrigin(enum.StrEnum):
    LIVE = "live"
    IMPORTED = "imported"


class Split(enum.StrEnum):
    DEV = "dev"
    # Never shown to whoever improves the pipeline.
    HOLDOUT = "holdout"


class LabelStatus(enum.StrEnum):
    # Its labels are true, and may not be all there is to say.
    PARTIAL = "partial"
    # Its labels are its whole output.
    COMPLETE = "complete"
    # No one can tell, so giving nothing is right.
    UNDECIDABLE = "undecidable"


class RunStatus(enum.StrEnum):
    SUCCEEDED = "succeeded"
    FAILED = "failed"


class Author(enum.StrEnum):
    PERSON = "person"
    AGENT = "agent"
    OUTCOME = "outcome"


class SignalKind(enum.StrEnum):
    # The output was right.
    POSITIVE = "positive"
    # Something expected is not there: a false negative.
    MISSING = "missing"
    # Something there is not right: a false positive.
    WRONG = "wrong"


class SignalSource(enum.StrEnum):
    # A person said so.
    REPORT = "report"
    # A person kept or changed an output in their work.
    ACTION = "action"
    # Something succeeded that depends on the output.
    OUTCOME = "outcome"


class SignalStatus(enum.StrEnum):
    OPEN = "open"
    LABELLED = "labelled"
    DISMISSED = "dismissed"


def choice(of: type[enum.Enum], name: str) -> Enum:
    return Enum(
        of,
        name=name,
        native_enum=False,
        create_constraint=True,
        validate_strings=True,
        values_callable=enum_values,
    )
