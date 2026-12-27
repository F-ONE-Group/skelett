import datetime
from typing import Any

from skelett.api import ApiSchema


class AuditEntrySchema(ApiSchema):
    """An entry of the trail, as a record's history shows it."""

    id: str
    occurred_at: datetime.datetime
    event: str
    record_kind: str
    record_id: str | None
    record_label: str | None
    actor_kind: str
    actor_label: str | None
    # {"field": {"old": …, "new": …}}, by the field's name in the model.
    changes: dict[str, Any] | None
    details: dict[str, Any] | None
