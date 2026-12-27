from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from typing import Self

from sqlalchemy.ext.asyncio import AsyncSession

from skelett.database.base import BaseWithTimestamps
from skelett.database.engine import session_factory


class BaseRepo:
    """A repo over one session: open() for a session of its own, or pass one in to
    share it, so what two repos write is one transaction."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    @classmethod
    @asynccontextmanager
    async def open(cls) -> AsyncGenerator[Self]:
        async with session_factory()() as session:
            yield cls(session)

    def add(self, row: BaseWithTimestamps) -> None:
        self.session.add(row)

    async def delete(self, row: BaseWithTimestamps) -> None:
        await self.session.delete(row)

    async def flush(self) -> None:
        await self.session.flush()

    async def commit(self) -> None:
        await self.session.commit()
