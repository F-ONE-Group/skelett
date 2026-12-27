"""The app's starts: the one an app deploys, and the browser test's own."""

import asyncio
import os
import subprocess
import sys
from pathlib import Path

from skelett.database import migrate_database
from skelett.testing import Client

from database.engine import engine

from .conftest import tests

_BACKEND = Path(__file__).resolve().parents[1]

# Somebody signed out asks for a new password for the seed's admin, looks for the mail
# and signs in with the password the seed's source has.
_TRIES = """
from litestar.testing import TestClient
from {module} import app
with TestClient(app=app) as client:
    client.post("/api/account-links", json={{"login": "admin@example.test"}})
    outbox = client.get("/api/outbox")
    signed_in = client.post(
        "/api/session",
        json={{"login": "admin@example.test", "password": "reference-password"}},
    )
    print("outbox", outbox.status_code, "sign-in", signed_in.status_code)
    if outbox.status_code == 200:
        print("mailed", [(mail["to"], mail["purpose"]) for mail in outbox.json()])
"""


def _started(module: str, **environment: str) -> list[str]:
    """What the tries find at the app the module starts, in a process of its own."""
    done = subprocess.run(
        [sys.executable, "-c", _TRIES.format(module=module)],
        cwd=_BACKEND,
        env={**os.environ, **environment},
        check=False,
        capture_output=True,
        text=True,
        timeout=60,
    )
    found = [
        line
        for line in done.stdout.splitlines()
        if line.startswith(("outbox", "mailed"))
    ]
    assert found, done.stderr[-2000:]
    return found


def test_the_app_an_app_deploys_has_no_seed_and_no_outbox_whatever_it_is_told() -> None:
    # Nor by a setting of its environment, such as one named for the seed.
    assert _started("app.app", REFERENCE_SEED="true") == ["outbox 404 sign-in 401"]


def test_the_browser_test_s_app_is_seeded_and_shows_what_it_mailed() -> None:
    assert _started("app.e2e") == [
        "outbox 200 sign-in 200",
        "mailed [('admin@example.test', 'password')]",
    ]


def test_a_start_waits_while_another_brings_the_database_to_its_newest_revision() -> (
    None
):
    settings = _BACKEND / "pyproject.toml"

    async def test(client: Client) -> None:
        async with engine.connect() as first, engine.connect() as second:
            newest = await migrate_database(first, settings)
            assert newest is not None
            # The first has not ended yet: a second worker starts meanwhile.
            waiting = asyncio.ensure_future(migrate_database(second, settings))
            done, _ = await asyncio.wait([waiting], timeout=0.3)
            assert not done
            await first.commit()
            assert await asyncio.wait_for(waiting, 10) == newest

    tests.with_app(test)
