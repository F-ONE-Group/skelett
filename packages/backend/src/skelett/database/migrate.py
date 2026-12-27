"""Brings a database to the newest revision of the app's migrations."""

from pathlib import Path

from alembic import command
from alembic.config import Config
from alembic.runtime.migration import MigrationContext
from sqlalchemy import Connection, text
from sqlalchemy.ext.asyncio import AsyncConnection

# What a process holds while it migrates, as a number the database locks by: "skelett".
_LOCK = int.from_bytes(b"skelett")


async def migrate_database(connection: AsyncConnection, settings: Path) -> str | None:
    """Applies the revisions the database does not have yet, oldest first, in the
    connection's transaction: all of them apply, or the database stays as it was.
    settings is the app's pyproject.toml, which has Alembic's under [tool.alembic].
    Returns the revision the database is at then.

    One process migrates a database at a time. Another that starts meanwhile, as a
    second worker or replica does, waits until the first's transaction ends, and then
    finds nothing left to apply."""

    def upgrade(handed_over: Connection) -> str | None:
        handed_over.execute(
            text("SELECT pg_advisory_xact_lock(:lock)"), {"lock": _LOCK}
        )
        config = Config(toml_file=settings)
        # The app's migrations/env.py works on the connection it finds here.
        config.attributes["connection"] = handed_over
        command.upgrade(config, "head")
        return MigrationContext.configure(handed_over).get_current_revision()

    return await connection.run_sync(upgrade)
