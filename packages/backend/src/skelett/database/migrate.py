"""Brings a database to the newest revision of the app's migrations."""

from pathlib import Path

from alembic import command
from alembic.config import Config
from alembic.runtime.migration import MigrationContext
from sqlalchemy import Connection
from sqlalchemy.ext.asyncio import AsyncConnection


async def migrate_database(connection: AsyncConnection, settings: Path) -> str | None:
    """Applies the revisions the database does not have yet, oldest first, in the
    connection's transaction: all of them apply, or the database stays as it was.
    settings is the app's pyproject.toml, which has Alembic's under [tool.alembic].
    Returns the revision the database is at then."""

    def upgrade(handed_over: Connection) -> str | None:
        config = Config(toml_file=settings)
        # The app's migrations/env.py works on the connection it finds here.
        config.attributes["connection"] = handed_over
        command.upgrade(config, "head")
        return MigrationContext.configure(handed_over).get_current_revision()

    return await connection.run_sync(upgrade)
