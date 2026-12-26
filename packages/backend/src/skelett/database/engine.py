"""The app's connection to its database. An app connects once, as it starts; repos
open their sessions on that connection from then on."""

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import NullPool

_factory: async_sessionmaker[AsyncSession] | None = None


def connect(url: str, *, pooled: bool = True) -> AsyncEngine:
    """Makes the app's engine, and makes it the one repos open their sessions on.
    Unpooled for what runs on more than one event loop, as tests do.

    An error of a statement does not quote what it was given: a value can be a secret,
    which a message would carry into the log and onto a page."""
    global _factory
    engine = (
        create_async_engine(url, hide_parameters=True)
        if pooled
        else create_async_engine(url, poolclass=NullPool, hide_parameters=True)
    )
    _factory = async_sessionmaker(engine, expire_on_commit=False)
    return engine


def session_factory() -> async_sessionmaker[AsyncSession]:
    """What makes a session outside a request, such as in a worker."""
    if _factory is None:
        raise RuntimeError(
            "No database is connected: call skelett.database.connect(url) first"
        )
    return _factory
