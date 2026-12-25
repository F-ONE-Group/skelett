import asyncio
import datetime
from collections.abc import Awaitable, Callable, Collection, Coroutine
from typing import Any, TypeVar

from litestar import Litestar
from litestar.testing import AsyncTestClient
from sqlalchemy import MetaData, text
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine

from skelett.ports import ClockPort

T = TypeVar("T")

Client = AsyncTestClient[Any]


class AppTests:
    """An app's tests against the app as it is, on a database of their own. An app's
    conftest makes one, of its app, its engine and its models' metadata:

        tests = AppTests(app, engine, models.metadata)

        @pytest.fixture(scope="session", autouse=True)
        def database() -> Iterator[None]:
            tests.make_database()
            yield
            tests.dispose()

    and a test is a function of the client, which with_app runs on empty tables. The
    engine is unpooled (connect(url, pooled=False)): the test client serves the app on
    a loop of its own, beside the tests'. kept names the tables a test finds filled,
    such as a list the migrations write."""

    def __init__(
        self,
        app: Litestar,
        engine: AsyncEngine,
        metadata: MetaData,
        *,
        kept: Collection[str] = (),
    ) -> None:
        self.app = app
        self.engine = engine
        self.metadata = metadata
        self.kept = kept
        # Every test runs on this one loop.
        self._loop = asyncio.new_event_loop()
        # How far the app's clock is ahead of the machine's.
        self._ahead = datetime.timedelta()
        ClockPort.use(lambda: datetime.datetime.now(datetime.UTC) + self._ahead)

    def run(self, work: Coroutine[Any, Any, T]) -> T:
        return self._loop.run_until_complete(work)

    def later(self, seconds: float) -> None:
        """Moves the app's clock on, for what the app does only after a while, such as
        ending a session."""
        self._ahead += datetime.timedelta(seconds=seconds)

    def make_database(self) -> None:
        """Makes the tests' database anew, empty: the one the engine's URL names. The
        app brings it to its newest revision as it starts."""

        async def make() -> None:
            url = self.engine.url
            admin = create_async_engine(
                url.set(database="postgres"), isolation_level="AUTOCOMMIT"
            )
            async with admin.connect() as connection:
                await connection.execute(
                    text(f'DROP DATABASE IF EXISTS "{url.database}" WITH (FORCE)')
                )
                await connection.execute(text(f'CREATE DATABASE "{url.database}"'))
            await admin.dispose()

        self.run(make())

    def dispose(self) -> None:
        self.run(self.engine.dispose())

    def with_app(self, test: Callable[[Client], Awaitable[None]]) -> None:
        """Runs the test against the app, started on empty tables, with the app's clock
        at the machine's."""

        async def work() -> None:
            self._ahead = datetime.timedelta()
            async with AsyncTestClient(app=self.app) as client:
                tables = ", ".join(
                    f'"{table.name}"'
                    for table in self.metadata.sorted_tables
                    if table.name not in self.kept
                )
                if tables:
                    async with self.engine.begin() as connection:
                        await connection.execute(text(f"TRUNCATE {tables} CASCADE"))
                await test(client)

        self.run(work())
