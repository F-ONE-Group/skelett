"""A grid's saved views, each person's own."""

import asyncio
import threading
from typing import Any

from skelett.database import BaseRepo
from skelett.grid_views import GridViewConfigSchema, GridViewModel
from skelett.testing import Client, sign_in

from .conftest import tests
from .example.app import access

# As the DataGrid of @f-one/skelett keeps its state, with one filter of each kind.
_CONFIG: dict[str, Any] = {
    "columns": ["name", "price", "dueOn"],
    "sort": {"column": "price", "descending": True},
    "search": "pal",
    "filters": [
        {"kind": "text", "column": "name", "operator": "contains", "value": "pal"},
        {"kind": "number", "column": "price", "min": 10, "max": None},
        {"kind": "date", "column": "dueOn", "start": "2027-01-01", "end": None},
        {"kind": "enum", "column": "status", "values": ["open", "late"]},
        {"kind": "boolean", "column": "fragile", "value": True},
    ],
}


def _view(view_id: str, name: str, default: bool = False, grid: str = "items") -> Any:
    return {
        "id": view_id,
        "grid": grid,
        "name": name,
        "isDefault": default,
        "config": _CONFIG,
    }


def test_a_view_is_read_back_as_the_grid_saved_it() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access)
        saved = await client.put(
            "/grid-views/grdv_aaaaaaaaaa", json=_view("grdv_aaaaaaaaaa", "Open")
        )
        assert saved.status_code == 200, saved.text
        (read,) = (await client.get("/grid-views?grid=items")).json()
        assert read == _view("grdv_aaaaaaaaaa", "Open")
        assert (await client.get("/grid-views?grid=orders")).json() == []

        refused = await client.put(
            "/grid-views/grdv_bbbbbbbbbb",
            json={
                **_view("grdv_bbbbbbbbbb", "Bad"),
                "config": {**_CONFIG, "filters": [{"kind": "colour", "column": "x"}]},
            },
        )
        assert refused.status_code == 400

    tests.with_app(test)


def test_a_grid_opens_with_one_default_at_most() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access)
        for view_id, name, grid in [
            ("grdv_aaaaaaaaaa", "Open", "items"),
            ("grdv_bbbbbbbbbb", "Late", "items"),
            ("grdv_cccccccccc", "Open", "orders"),
        ]:
            saved = await client.put(
                f"/grid-views/{view_id}", json=_view(view_id, name, True, grid)
            )
            assert saved.status_code == 200, saved.text
        defaults = {
            view["name"]: view["isDefault"]
            for view in (await client.get("/grid-views?grid=items")).json()
        }
        assert defaults == {"Late": True, "Open": False}
        # Another grid's default is its own.
        (orders,) = (await client.get("/grid-views?grid=orders")).json()
        assert orders["isDefault"] is True

    tests.with_app(test)


def _save_slowly(account_id: str, written: threading.Event) -> None:
    """Another save of the person's, on a thread of its own: it has written its view
    as the default, and takes a while to end."""

    async def save() -> None:
        async with BaseRepo.open() as repo:
            repo.add(
                GridViewModel(
                    id="grdv_aaaaaaaaaa",
                    account_id=account_id,
                    grid="items",
                    name="Theirs",
                    is_default=True,
                    config=GridViewConfigSchema.model_validate(_CONFIG),
                )
            )
            await repo.flush()
            written.set()
            await asyncio.sleep(0.3)
            await repo.commit()

    asyncio.run(save())


def test_two_who_make_a_default_at_once_leave_one() -> None:
    async def test(client: Client) -> None:
        me = await sign_in(client, access)
        assert me.account_id is not None
        written = threading.Event()
        other_tab = threading.Thread(target=_save_slowly, args=(me.account_id, written))
        other_tab.start()
        try:
            assert written.wait(5)
            # It waits for the other to end, and is refused once that one has.
            mine = await client.put(
                "/grid-views/grdv_bbbbbbbbbb",
                json=_view("grdv_bbbbbbbbbb", "Mine", True),
            )
        finally:
            other_tab.join()
        assert mine.status_code == 409
        views = (await client.get("/grid-views?grid=items")).json()
        assert [(view["name"], view["isDefault"]) for view in views] == [
            ("Theirs", True)
        ]

    tests.with_app(test)


def test_a_view_is_no_larger_than_a_grid_makes_one() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access)
        long_filter = {"kind": "text", "column": "name", "operator": "contains"}
        for config in [
            {**_CONFIG, "search": "x" * 201},
            {**_CONFIG, "columns": ["c" * 101]},
            {**_CONFIG, "columns": ["name"] * 201},
            {**_CONFIG, "sort": {"column": "c" * 101, "descending": False}},
            {**_CONFIG, "filters": [{**long_filter, "value": "x" * 201}]},
            {**_CONFIG, "filters": [{**long_filter, "value": "x"}] * 201},
            {
                **_CONFIG,
                "filters": [{"kind": "enum", "column": "s", "values": ["v"] * 201}],
            },
        ]:
            refused = await client.put(
                "/grid-views/grdv_aaaaaaaaaa",
                json={**_view("grdv_aaaaaaaaaa", "Large"), "config": config},
            )
            assert refused.status_code == 400, refused.text
        assert (await client.get("/grid-views?grid=items")).json() == []

        # What is no view's id is no view.
        for no_id in ["grdv_" + "a" * 20, "item_aaaaaaaaaa"]:
            refused = await client.put(f"/grid-views/{no_id}", json=_view(no_id, "N"))
            assert refused.status_code == 404, refused.text

    tests.with_app(test)


def test_a_view_is_its_maker_s_own() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, login="ann@example.test")
        await client.put(
            "/grid-views/grdv_aaaaaaaaaa", json=_view("grdv_aaaaaaaaaa", "Ann's", True)
        )

        await sign_in(client, access, login="ben@example.test")
        assert (await client.get("/grid-views?grid=items")).json() == []
        taken = await client.put(
            "/grid-views/grdv_aaaaaaaaaa", json=_view("grdv_aaaaaaaaaa", "Ben's")
        )
        assert taken.status_code == 404
        assert (await client.delete("/grid-views/grdv_aaaaaaaaaa")).status_code == 204
        # Ben's own default leaves Ann's alone.
        await client.put(
            "/grid-views/grdv_bbbbbbbbbb", json=_view("grdv_bbbbbbbbbb", "Ben's", True)
        )

        await sign_in(client, access, login="ann@example.test")
        (hers,) = (await client.get("/grid-views?grid=items")).json()
        assert (hers["name"], hers["isDefault"]) == ("Ann's", True)
        assert (await client.delete("/grid-views/grdv_aaaaaaaaaa")).status_code == 204
        assert (await client.get("/grid-views?grid=items")).json() == []

    tests.with_app(test)
