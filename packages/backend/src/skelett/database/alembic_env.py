"""What an app's migrations/env.py is: it gives Alembic a connection to work on and
the tables the models describe, which a new revision is drawn up against."""

import asyncio
import logging
from typing import Literal

from alembic import context
from alembic.autogenerate.api import AutogenContext
from sqlalchemy import Connection, MetaData
from sqlalchemy.ext.asyncio import AsyncEngine

from skelett.database.base import PydanticJSONB


def _render(
    kind: str, item: object, autogenerate: AutogenContext
) -> str | Literal[False]:
    """How a new revision writes what Alembic would write wrongly. A column that holds
    a Pydantic type is JSONB to the database, and a revision says only that: it stays
    as it was written, whatever becomes of the app's types."""
    if kind == "type" and isinstance(item, PydanticJSONB):
        autogenerate.imports.add("from sqlalchemy.dialects import postgresql")
        return "postgresql.JSONB()"
    return False


def run_migrations(metadata: MetaData, engine: AsyncEngine) -> None:
    """All of an app's migrations/env.py:

        import models
        from database.engine import engine
        from skelett.database import run_migrations

        run_migrations(models.metadata, engine)

    The app hands over the connection it migrates on when it starts
    (migrate_database). The command line has none to hand over, so there the app's
    engine opens one, on an event loop of its own."""

    def run(connection: Connection) -> None:
        context.configure(
            connection=connection, target_metadata=metadata, render_item=_render
        )
        with context.begin_transaction():
            context.run_migrations()

    async def run_on_own_connection() -> None:
        async with engine.connect() as connection:
            await connection.run_sync(run)
        await engine.dispose()

    handed_over: Connection | None = context.config.attributes.get("connection")
    if handed_over is None:
        # On the command line nothing has set up logging, and Alembic says what it
        # applies.
        logging.basicConfig(level=logging.INFO, format="%(message)s")
        asyncio.run(run_on_own_connection())
    else:
        run(handed_over)
