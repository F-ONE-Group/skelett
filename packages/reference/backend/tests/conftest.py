"""The tests run the app as it is, on a database of their own."""

import os
from collections.abc import Iterator

os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://skelett:skelett@localhost:5436/reference_test",
)
os.environ["DATABASE_POOLED"] = "false"
os.environ["REFERENCE_SEED"] = "false"

import pytest
from skelett.testing import AppTests

import models
from app.app import app
from database.engine import engine

tests = AppTests(app, engine, models.metadata)


@pytest.fixture(scope="session", autouse=True)
def database() -> Iterator[None]:
    tests.make_database()
    yield
    tests.dispose()
