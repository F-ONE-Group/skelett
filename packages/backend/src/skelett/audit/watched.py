"""What the trail records by itself: the models an app names, each with how an entry
names its rows."""

from collections.abc import Mapping
from dataclasses import dataclass, field
from typing import Any

from skelett.database import BaseWithTimestamps

# What every row has and no entry says: when it was written, and how often.
ALWAYS_LEFT_OUT = frozenset({"created_at", "updated_at", "revision"})


@dataclass(frozen=True)
class Watched:
    model: type[BaseWithTimestamps]
    kind: str
    label: str | None
    scope: str | None
    parent: tuple[str, str] | None
    left_out: frozenset[str]
    redacted: frozenset[str]
    created_as: str
    deleted_as: str
    marked_as: Mapping[str, str] = field(default_factory=dict[str, str])


_watched: dict[type[Any], Watched] = {}


def watch(
    model: type[BaseWithTimestamps],
    kind: str,
    *,
    label: str | None = None,
    scope: str | None = None,
    parent: tuple[str, str] | None = None,
    left_out: frozenset[str] | set[str] = frozenset(),
    redacted: frozenset[str] | set[str] = frozenset(),
    created_as: str = "created",
    deleted_as: str = "deleted",
    marked_as: Mapping[str, str] | None = None,
) -> None:
    """Records every row of the model that is made, changed or deleted, in the
    transaction that does it: whatever code writes the row, a trace is left, and a
    change that is rolled back leaves none.

    kind is what the entries call the record, such as "order". label names the field
    that says which one, as a person reads it, such as its number. scope names the
    field with the scope the row is of, where it has one. parent says whose page shows
    the row's entries, for a row that is part of another record: ("order", "order_id").
    A field in left_out is never recorded; one in redacted is recorded as changed,
    without its values, as a secret is. created_as and deleted_as word the row's
    making and deleting where they are something else, such as "signed_in".
    marked_as words a change that gives one of these fields a value where it had none,
    such as {"revoked_at": "revoked"} for a key that is revoked: an entry of that
    action, with the change, and not "updated".

    What is written past the ORM, with a bulk UPDATE or DELETE, is not seen: an
    operation that does that records it itself."""
    if kind != kind.strip().lower() or not kind or "." in kind:
        raise ValueError(f"A kind is one lower-case word, not {kind!r}")
    _watched[model] = Watched(
        model=model,
        kind=kind,
        label=label,
        scope=scope,
        parent=parent,
        left_out=frozenset(left_out) | ALWAYS_LEFT_OUT,
        redacted=frozenset(redacted),
        created_as=created_as,
        deleted_as=deleted_as,
        marked_as=dict(marked_as or {}),
    )


def watched(model: type[Any]) -> Watched | None:
    return _watched.get(model)
