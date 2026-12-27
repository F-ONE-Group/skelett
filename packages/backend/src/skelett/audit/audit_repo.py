import datetime

from sqlalchemy import delete, select, text

from skelett.audit.audit_entry_model import (
    PROTECTED_BY,
    AuditEntryModel,
    is_protection,
)
from skelett.database import BaseRepo
from skelett.rows import RowSelect


class AuditRepo(BaseRepo):
    """Reading the trail, and letting go of what an app keeps no longer. Nothing here
    writes it: the recording does, and only adds."""

    async def history(
        self, kind: str, record_id: str, limit: int = 200
    ) -> list[AuditEntryModel]:
        """What happened to the record and to what is part of it, the newest first:
        what the record's page shows as its history."""
        found = await self.session.scalars(
            select(AuditEntryModel)
            .where(
                AuditEntryModel.root_kind == kind,
                AuditEntryModel.root_id == record_id,
            )
            .order_by(AuditEntryModel.position.desc())
            .limit(limit)
        )
        return list(found)

    @staticmethod
    def rows(scopes: set[str] | None = None) -> RowSelect:
        """The trail as a list a grid pages through, with RowPageRepo and a row schema
        of the app's: all of it, or the entries of these scopes, as a principal's
        scopes() gives them."""
        entries = select(*AuditEntryModel.__table__.columns)
        if scopes is None:
            return entries
        return entries.where(AuditEntryModel.scope.in_(scopes))

    async def delete_before(self, before: datetime.datetime, limit: int) -> int:
        """Deletes at most `limit` entries from before the instant, the oldest first,
        and says how many: for an app whose protection says how many years an entry
        is kept. The database refuses the lot where one of them is younger than that,
        and refuses every one where the protection names no period."""
        deleted = await self.session.scalars(
            delete(AuditEntryModel)
            .where(
                AuditEntryModel.id.in_(
                    select(AuditEntryModel.id)
                    .where(AuditEntryModel.occurred_at < before)
                    .order_by(AuditEntryModel.occurred_at, AuditEntryModel.position)
                    .limit(limit)
                )
            )
            .returning(AuditEntryModel.id)
        )
        return len(deleted.all())

    async def is_protected(self) -> bool:
        """Whether the database refuses what protection says it does: its triggers
        are there, switched on, and run what protection wrote."""
        found = await self.session.execute(text(PROTECTED_BY))
        return is_protection([(name, fires, source) for name, fires, source in found])


async def check_protected() -> None:
    """Stops the app where the database would let an entry be changed or deleted, or
    the trail be emptied: for its on_startup, after the database was brought to its
    newest revision. It asks for the triggers protection makes and for what they
    run, so a trail protected by an earlier skelett stops the app too, until a
    revision runs protection again."""
    async with AuditRepo.open() as repo:
        if not await repo.is_protected():
            raise RuntimeError(
                "The audit trail is not protected: the revision that makes "
                "audit_trail runs skelett.audit.protection(), and so does a later one "
                "where it was made by an earlier skelett"
            )
