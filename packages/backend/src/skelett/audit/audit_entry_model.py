import datetime
from typing import Any

from sqlalchemy import DDL, BigInteger, DateTime, Identity, Index, String, event
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from skelett.database import BaseWithTimestamps, id_column
from skelett.ports import ClockPort


class AuditEntryModel(BaseWithTimestamps):
    """One thing that happened to a record: who did what to it, when, and from what
    to what. Written once, in the transaction of what it records, and never changed
    or deleted while it is kept, which the database refuses (protection).

    It names what it is about by plain values, without foreign keys: an entry
    outlives the record, the account and the scope it names, and what they were
    called is kept as it was then."""

    __tablename__ = "audit_trail"
    __table_args__ = (
        Index("ix_audit_trail_root", "root_kind", "root_id", "occurred_at"),
        Index("ix_audit_trail_record", "record_kind", "record_id"),
        Index("ix_audit_trail_occurred", "occurred_at"),
    )

    id: Mapped[str] = id_column("audt")
    # Its place in the trail, which the database counts: entries are read in the order
    # they were written, also where two were written in the same instant.
    position: Mapped[int] = mapped_column(
        BigInteger, Identity(always=True), nullable=False, unique=True
    )
    occurred_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=ClockPort.now
    )
    # What happened, as "<kind>.<action>": order.updated, order.released.
    event: Mapped[str] = mapped_column(String(160), nullable=False)
    # What it happened to: its kind, such as "order", its id, and what it was called.
    record_kind: Mapped[str] = mapped_column(String(100), nullable=False)
    record_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    record_label: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # The record whose page shows it: an order for its lines, the record itself else.
    root_kind: Mapped[str] = mapped_column(String(100), nullable=False)
    root_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    # The part of the app's data it is of, as permissions name scopes; None for all.
    scope: Mapped[str | None] = mapped_column(String(100), nullable=True)
    # Who did it: a "person" by their account, a "key", or the "system" itself.
    actor_kind: Mapped[str] = mapped_column(String(20), nullable=False)
    actor_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    actor_label: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # {"field": {"old": …, "new": …}}, by the field's name in the model; a field kept
    # secret says {"redacted": true}.
    changes: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    # What else the event says, as whoever recorded it gave it.
    details: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)


_TRIGGER = "audit_trail_append_only"


def protection(kept_years: int | None = None) -> tuple[str, str]:
    """What makes the database refuse a change to an entry, whoever asks: the app's
    own code, a script, a person with a console. Its statements, one by one. An app's
    revision that makes the table runs them, since Alembic draws up no triggers:

        for statement in protection():
            op.execute(statement)

    An entry is never changed, and never deleted either, unless the app says how many
    years it keeps one: an app that may not keep what it knows of a person for ever
    says kept_years, and an entry may be deleted once it is older than that, by the
    database's own clock, and not a day before. AuditRepo.delete_before deletes them.
    Run again in a later revision, the statements replace what an earlier one made,
    which is how a period is set or changed.

    Emptying the whole table at once (TRUNCATE) is not refused: tests do it, and the
    role the app runs as in production is not given that privilege."""
    if kept_years is None:
        kept, let_go = "", ""
    elif kept_years < 1:
        raise ValueError(f"An entry is kept a year at least, not {kept_years!r}")
    else:
        kept = f" and kept {kept_years} years"
        let_go = f"""
        IF TG_OP = 'DELETE'
            AND OLD.occurred_at < now() - interval '{int(kept_years)} years'
        THEN
            RETURN OLD;
        END IF;"""
    return (
        f"""
    CREATE OR REPLACE FUNCTION audit_trail_is_append_only() RETURNS trigger AS $$
    BEGIN{let_go}
        RAISE EXCEPTION 'The audit trail is written once{kept}: % is refused', TG_OP;
    END;
    $$ LANGUAGE plpgsql
    """,
        f"""
    CREATE OR REPLACE TRIGGER {_TRIGGER}
    BEFORE UPDATE OR DELETE ON audit_trail
    FOR EACH ROW EXECUTE FUNCTION audit_trail_is_append_only()
    """,
    )


# Asks whether the protection is there.
IS_PROTECTED = f"""
    SELECT count(*) FROM pg_trigger
    WHERE tgname = '{_TRIGGER}' AND tgrelid = 'audit_trail'::regclass AND tgenabled = 'O'
"""

# Where the table is made from the models as they are, and not by a revision, it is
# protected as it is made, and keeps every entry.
for _statement in protection():
    # DDL reads a % as the start of a placeholder of its own.
    event.listen(
        AuditEntryModel.__table__,
        "after_create",
        DDL(_statement.replace("%", "%%")),
    )
