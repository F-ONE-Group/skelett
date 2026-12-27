import asyncio
import datetime
from collections.abc import Awaitable, Callable, Collection, Coroutine
from typing import Any, TypeVar

from litestar import Litestar
from litestar.testing import AsyncTestClient
from sqlalchemy import MetaData, text
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine

from skelett.access import Access, AccessRepo, Attempts, Permission, Principal
from skelett.ports import ClockPort

T = TypeVar("T")

Client = AsyncTestClient[Any]

# The triggers that refuse to empty their table, each with its table: the ones that are
# switched on and fire as a table is truncated, which pg_trigger.tgtype writes as 32.
_REFUSE_EMPTYING = """
    SELECT tables.relname, triggers.tgname
    FROM pg_trigger AS triggers
    JOIN pg_class AS tables ON tables.oid = triggers.tgrelid
    WHERE NOT triggers.tgisinternal
        AND triggers.tgtype & 32 <> 0 AND triggers.tgenabled = 'O'
"""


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
    such as a list the migrations write.

    The tests drop their database and make it anew, and empty its tables before each
    test: so the engine's database is one named for them, with a name that ends in
    _test, and there are no tests on any other."""

    def __init__(
        self,
        app: Litestar,
        engine: AsyncEngine,
        metadata: MetaData,
        *,
        kept: Collection[str] = (),
    ) -> None:
        if not (engine.url.database or "").endswith("_test"):
            raise ValueError(
                f"The tests drop and empty their database, and {engine.url.database!r} "
                "is not named for them: its name ends in _test"
            )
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
            # What was tried, counted in the process, starts anew as after a restart.
            Attempts.forget_all()
            async with AsyncTestClient(app=self.app) as client:
                tables = ", ".join(
                    f'"{table.name}"'
                    for table in self.metadata.sorted_tables
                    if table.name not in self.kept
                )
                if tables:
                    await self._empty(tables)
                await test(client)

        self.run(work())

    async def _empty(self, tables: str) -> None:
        """Empties the tables at once. One that refuses to be emptied, as the audit
        trail does, is emptied all the same: the tests' role owns it, and switches
        the refusal off for as long."""
        async with self.engine.begin() as connection:
            refusing = [
                f'ALTER TABLE "{table}" {{}} TRIGGER "{trigger}"'
                for table, trigger in await connection.execute(text(_REFUSE_EMPTYING))
                if f'"{table}"' in tables.split(", ")
            ]
            for switch in refusing:
                await connection.execute(text(switch.format("DISABLE")))
            await connection.execute(text(f"TRUNCATE {tables} CASCADE"))
            for switch in refusing:
                await connection.execute(text(switch.format("ENABLE")))


async def sign_in(
    client: Client,
    access: Access,
    *permissions: Permission | str,
    scope: str | None = None,
    login: str = "tester@example.test",
) -> Principal:
    """Signs the client in as a person who holds these permissions, in the scope or
    everywhere, and nothing else: an account of that login, made where there is none,
    with a role of exactly these. The client's requests carry the session's cookie
    from then on. A test of what a role may do signs in with what the role holds, and
    again with one less."""
    async with AccessRepo.open() as repo:
        service = access.service(repo)
        account = await repo.account_by_login(service.login_of(login))
        if account is None:
            account = await service.add_account(login, login.split("@")[0].title())
        names = sorted(str(permission) for permission in permissions)
        role = await service.keep_role("test: " + ", ".join(names), names)
        await service.grant(account.id, role.id, scope)
        signed_in = await service.start_session(account, "test")
        await repo.commit()
    client.cookies.set(access.cookie, signed_in.token)
    return signed_in.principal
