"""A grid's saved views, each person's own."""

from typing import Any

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
