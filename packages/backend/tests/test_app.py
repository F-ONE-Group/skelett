"""An app's start, and the database its tests run on."""

from typing import Any

import pytest
from litestar import get
from litestar.exceptions import ImproperlyConfiguredException
from litestar.testing import AsyncTestClient
from sqlalchemy.ext.asyncio import create_async_engine

from skelett.app import create_app
from skelett.testing import AppTests

from .conftest import tests
from .example.app import access, app, engine
from .example.models import metadata


def test_an_app_with_a_route_for_nobody_stops_before_it_touches_its_database() -> None:
    started: list[str] = []

    @get("/unsaid")
    async def unsaid() -> dict[str, Any]:
        return {}

    async def seed() -> None:
        started.append("seed")

    unsafe = create_app(
        routes=[unsaid],
        access=access,
        engine=engine,
        metadata=metadata,
        path="/",
        on_startup=[seed],
    )

    async def start() -> None:
        async with AsyncTestClient(app=unsafe):
            pass

    # The test client raises what stopped the app inside a group of its own.
    route_for_nobody = pytest.RaisesExc(ImproperlyConfiguredException, match="unsaid")
    with pytest.RaisesGroup(
        route_for_nobody, allow_unwrapped=True, flatten_subgroups=True
    ):
        tests.run(start())
    assert started == []


@pytest.mark.parametrize("database", ["skelett", "skelett_test_copy", "postgres"])
def test_tests_run_on_no_database_but_one_named_for_them(database: str) -> None:
    url = engine.url.set(database=database)
    with pytest.raises(ValueError, match="_test"):
        AppTests(app, create_async_engine(url), metadata)
