"""The API's contract with the pages: how a schema is written on the wire, and how a
request is refused."""

from skelett.api.api_schema import ApiSchema
from skelett.api.refusals import (
    Refused,
    StaleRecord,
    log_unexpected_error,
    refusal_handlers,
    same_revision,
)

__all__ = [
    "ApiSchema",
    "Refused",
    "StaleRecord",
    "log_unexpected_error",
    "refusal_handlers",
    "same_revision",
]
