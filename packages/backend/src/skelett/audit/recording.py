"""Writing the trail: by itself, as watched rows are flushed, and by an operation, for
what changes no row."""

import dataclasses
import datetime
import math
from decimal import Decimal
from enum import Enum
from typing import Any, cast
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy import event, insert
from sqlalchemy import inspect as inspection
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session, UOWTransaction

from skelett.access import current_principal
from skelett.audit.audit_entry_model import AuditEntryModel
from skelett.audit.watched import Watched, watched
from skelett.database import generate_id
from skelett.ports import ClockPort

_REDACTED: dict[str, Any] = {"redacted": True}
_LABEL_LENGTH = 255

Changes = dict[str, dict[str, Any]]


def to_json(value: Any) -> Any:
    """The value as plain JSON, as an entry keeps it. What is binary is not kept."""
    if value is None or isinstance(value, bool | int | str):
        return value
    if isinstance(value, float):
        return value if math.isfinite(value) else None
    if isinstance(value, Enum):
        return to_json(value.value)
    if isinstance(value, UUID | Decimal):
        return str(value)
    if isinstance(value, datetime.datetime | datetime.date | datetime.time):
        return value.isoformat()
    if isinstance(value, BaseModel):
        return value.model_dump(mode="json")
    if dataclasses.is_dataclass(value) and not isinstance(value, type):
        return to_json(dataclasses.asdict(value))
    if isinstance(value, dict):
        items = cast("dict[Any, Any]", value).items()
        return {str(key): to_json(item) for key, item in items}
    if isinstance(value, list | tuple | set | frozenset):
        return [to_json(item) for item in cast("list[Any]", value)]
    if isinstance(value, bytes | bytearray | memoryview):
        return _REDACTED
    return str(value)


def _actor() -> dict[str, Any]:
    """Who is doing it: whoever the request is from, or the system itself."""
    principal = current_principal()
    if principal is None:
        return {"actor_kind": "system", "actor_id": None, "actor_label": None}
    return {
        "actor_kind": "key" if principal.api_key_id else "person",
        "actor_id": principal.api_key_id or principal.account_id,
        "actor_label": principal.name[:_LABEL_LENGTH],
    }


def _entry(
    event_name: str,
    *,
    record_kind: str,
    record_id: str | None,
    record_label: str | None,
    root: tuple[str, str | None] | None,
    scope: str | None,
    changes: Changes | None,
    details: dict[str, Any] | None,
) -> dict[str, Any]:
    root_kind, root_id = root or (record_kind, record_id)
    now = ClockPort.now()
    return {
        "id": generate_id("audt"),
        "created_at": now,
        "updated_at": now,
        "occurred_at": now,
        "event": event_name,
        "record_kind": record_kind,
        "record_id": record_id,
        "record_label": record_label[:_LABEL_LENGTH] if record_label else None,
        "root_kind": root_kind,
        "root_id": root_id,
        "scope": scope,
        "changes": changes or None,
        "details": to_json(details) if details else None,
        **_actor(),
    }


async def record(
    session: AsyncSession,
    event_name: str,
    *,
    record_id: str | None = None,
    record_label: str | None = None,
    root: tuple[str, str | None] | None = None,
    scope: str | None = None,
    changes: Changes | None = None,
    details: dict[str, Any] | None = None,
) -> None:
    """Records what changes no watched row: that an order was released to its carrier,
    that a report was exported, or a change made past the ORM. event_name is
    "<kind>.<action>", such as "order.released". It is written in the session's
    transaction, and so only if what it records is."""
    kind, _, action = event_name.rpartition(".")
    if not kind or not action:
        raise ValueError(f"An event is <kind>.<action>, not {event_name!r}")
    await session.execute(
        insert(AuditEntryModel),
        [
            _entry(
                event_name,
                record_kind=kind,
                record_id=record_id,
                record_label=record_label,
                root=root,
                scope=scope,
                changes=to_json(changes) if changes else None,
                details=details,
            )
        ],
    )


def _of(spec: Watched, row: Any, action: str, changes: Changes) -> dict[str, Any]:
    label = getattr(row, spec.label) if spec.label else None
    parent = spec.parent and (spec.parent[0], _text(getattr(row, spec.parent[1])))
    return _entry(
        f"{spec.kind}.{action}",
        record_kind=spec.kind,
        record_id=_text(getattr(row, "id", None)),
        record_label=None if label is None else str(to_json(label)),
        root=parent,
        scope=_text(getattr(row, spec.scope)) if spec.scope else None,
        changes=changes,
        details=None,
    )


def _text(value: Any) -> str | None:
    return None if value is None else str(value)


def _fields(spec: Watched, row: Any) -> list[str]:
    return [
        attribute.key
        for attribute in inspection(row).mapper.column_attrs
        if attribute.key not in spec.left_out and attribute.key != "id"
    ]


def _side(spec: Watched, row: Any, side: str) -> Changes:
    """Every field that has a value, as the new or the old side of a change."""
    state = inspection(row)
    return {
        name: _REDACTED if name in spec.redacted else {side: to_json(state.dict[name])}
        for name in _fields(spec, row)
        if state.dict.get(name) is not None
    }


def _changed(spec: Watched, row: Any) -> Changes:
    changes: Changes = {}
    state = inspection(row)
    for name in _fields(spec, row):
        history = state.attrs[name].history
        if not history.has_changes():
            continue
        old = history.deleted[0] if history.deleted else None
        new = history.added[0] if history.added else None
        if to_json(old) == to_json(new):
            continue
        changes[name] = (
            _REDACTED
            if name in spec.redacted
            else {"old": to_json(old), "new": to_json(new)}
        )
    return changes


def _updated_as(spec: Watched, changes: Changes) -> str:
    """How a change is worded: by the first field marked that it gives a value where
    it had none, or as updated."""
    for name, action in spec.marked_as.items():
        change = changes.get(name)
        if change and change.get("old") is None and change.get("new") is not None:
            return action
    return "updated"


def _spec(row: object) -> Watched | None:
    return watched(cast("type[Any]", type(row)))


@event.listens_for(Session, "after_flush")
def _record_flushed(session: Session, _: UOWTransaction) -> None:
    """Writes an entry for each watched row the flush made, changed or deleted, in the
    flush's own transaction. The rows still say what they were before it."""
    entries: list[dict[str, Any]] = []
    made: list[Any] = list(session.new)
    changed: list[Any] = list(session.dirty)
    deleted: list[Any] = list(session.deleted)
    for row in made:
        if spec := _spec(row):
            entries.append(_of(spec, row, spec.created_as, _side(spec, row, "new")))
    for row in changed:
        spec = _spec(row)
        if spec and (changes := _changed(spec, row)):
            entries.append(_of(spec, row, _updated_as(spec, changes), changes))
    for row in deleted:
        if spec := _spec(row):
            entries.append(_of(spec, row, spec.deleted_as, _side(spec, row, "old")))
    if entries:
        session.execute(insert(AuditEntryModel), entries)
