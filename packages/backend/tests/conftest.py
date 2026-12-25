"""The tests run the example app, on a database of their own in the Postgres of
compose.yaml, or the one TEST_DATABASE_URL names."""

from collections.abc import Iterator

import pytest

from skelett.testing import AppTests

from .example.app import app, engine
from .example.models import metadata

tests = AppTests(app, engine, metadata)


@pytest.fixture(scope="session", autouse=True)
def database() -> Iterator[None]:
    tests.make_database()
    yield
    tests.dispose()
