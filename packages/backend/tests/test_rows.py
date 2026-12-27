"""A list's pages, as a grid asks for them."""

import base64
import datetime
import enum
import json
from typing import Any

import pytest
from sqlalchemy import Boolean, Column, Enum, Integer, MetaData, String, Table, Time
from sqlalchemy import select as select_rows

from skelett.api import ApiSchema
from skelett.database import enum_values
from skelett.rows import RowPageRepo, RowPageRequest
from skelett.testing import Client, sign_in

from .conftest import tests
from .example.app import ItemPermission, access, engine

# By name: apple, Banana, cherry, Date, elder. Two have no price, two the same one.
_ITEMS = [
    ("item_0000000001", "cherry", "9.50", "2027-03-01"),
    ("item_0000000002", "apple", None, "2027-01-15"),
    ("item_0000000003", "Banana", "9.50", None),
    ("item_0000000004", "elder", "100.00", "2027-02-01"),
    ("item_0000000005", "Date", None, "2027-01-15"),
]


async def _fill(client: Client) -> None:
    await sign_in(client, access, ItemPermission.READ, ItemPermission.WRITE)
    for item_id, name, price, due_on in _ITEMS:
        saved = await client.put(
            f"/items/{item_id}",
            json={"id": item_id, "name": name, "price": price, "dueOn": due_on},
        )
        assert saved.status_code == 200, saved.text


async def _names(
    client: Client,
    field: str,
    descending: bool = False,
    filters: list[dict[str, Any]] | None = None,
    limit: int = 2,
) -> list[str]:
    """The list's names in the order asked for, read to its end a page at a time."""
    names: list[str] = []
    cursor: str | None = None
    for _ in range(10):
        page = await client.post(
            "/items/rows",
            json={
                "filters": filters or [],
                "sort": {"field": field, "descending": descending},
                "cursor": cursor,
                "limit": limit,
            },
        )
        assert page.status_code == 200, page.text
        body = page.json()
        assert len(body["rows"]) <= limit
        names += [row["name"] for row in body["rows"]]
        cursor = body["nextCursor"]
        if cursor is None:
            return names
    raise AssertionError("The list never ended")


def _is(field: str, operator: str, value: Any) -> dict[str, Any]:
    return {"kind": "comparison", "field": field, "operator": operator, "value": value}


def test_text_sorts_by_letter_before_case_across_pages() -> None:
    async def test(client: Client) -> None:
        await _fill(client)
        ascending = ["apple", "Banana", "cherry", "Date", "elder"]
        assert await _names(client, "name") == ascending
        assert await _names(client, "name", descending=True) == ascending[::-1]

    tests.with_app(test)


def test_rows_without_the_value_go_last_either_way_and_ties_go_by_id() -> None:
    async def test(client: Client) -> None:
        await _fill(client)
        # 9.50 twice, by id: cherry before Banana. Then the two without a price, by id.
        assert await _names(client, "price") == [
            "cherry",
            "Banana",
            "elder",
            "apple",
            "Date",
        ]
        assert await _names(client, "price", descending=True) == [
            "elder",
            "cherry",
            "Banana",
            "apple",
            "Date",
        ]
        # A page may end on any row: one at a time finds the same order.
        assert await _names(client, "price", limit=1) == await _names(client, "price")
        assert await _names(client, "dueOn", limit=1) == [
            "apple",
            "Date",
            "elder",
            "cherry",
            "Banana",
        ]

    tests.with_app(test)


def test_a_row_passes_every_filter_and_any_of_a_search() -> None:
    async def test(client: Client) -> None:
        await _fill(client)
        assert await _names(client, "name", filters=[_is("price", "eq", None)]) == [
            "apple",
            "Date",
        ]
        assert await _names(client, "name", filters=[_is("price", "gte", "9.5")]) == [
            "Banana",
            "cherry",
            "elder",
        ]
        assert await _names(
            client,
            "name",
            filters=[_is("price", "gte", "9.5"), _is("dueOn", "lt", "2027-03-01")],
        ) == ["elder"]
        assert await _names(
            client, "name", filters=[_is("name", "in", ["apple", "elder", "none"])]
        ) == ["apple", "elder"]
        search = {
            "kind": "any",
            "comparisons": [
                _is("name", "ilike", "%DAT%"),
                _is("id", "ilike", "%0003"),
            ],
        }
        assert await _names(client, "name", filters=[search]) == ["Banana", "Date"]

    tests.with_app(test)


def _cursor(value: object, key: object) -> str:
    return base64.urlsafe_b64encode(json.dumps([value, key]).encode()).decode()


def test_a_request_the_list_cannot_answer_is_refused() -> None:
    async def test(client: Client) -> None:
        await _fill(client)
        by_name = {"field": "name", "descending": False}
        requests: list[dict[str, Any]] = [
            {"filters": [], "sort": {"field": "revision", "descending": False}},
            {"filters": [_is("dueOn", "gt", "soon")], "sort": by_name},
            {"filters": [], "sort": by_name, "cursor": "not-a-cursor"},
            # A value of another type than its field's.
            {"filters": [_is("name", "eq", 5)], "sort": by_name},
            {"filters": [_is("price", "gte", True)], "sort": by_name},
            {"filters": [_is("price", "gte", "NaN")], "sort": by_name},
            {"filters": [_is("dueOn", "eq", 20270115)], "sort": by_name},
            {"filters": [_is("name", "in", ["apple", "a\u0000"])], "sort": by_name},
            # A pattern is for text, and has none of what the database cannot store.
            {"filters": [_is("price", "ilike", "%9%")], "sort": by_name},
            {"filters": [_is("name", "ilike", "%a\u0000b%")], "sort": by_name},
            # A cursor of another list, or of nobody's.
            {"filters": [], "sort": by_name, "cursor": _cursor({"a": 1}, "x")},
            {"filters": [], "sort": by_name, "cursor": _cursor("apple", "x\u0000")},
            {
                "filters": [],
                "sort": {"field": "dueOn", "descending": False},
                "cursor": _cursor("apple", "x"),
            },
        ]
        for request in requests:
            refused = await client.post("/items/rows", json=request)
            assert refused.status_code == 400, (request, refused.text)
            assert refused.json()["detail"]

    tests.with_app(test)


def test_a_pattern_takes_a_backslash_before_what_it_means_as_written() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.READ, ItemPermission.WRITE)
        names = ["100% Cotton", "1000 Cotton", "A_1", "AB1", "back\\slash"]
        for index, name in enumerate(names):
            item_id = f"item_000000000{index}"
            saved = await client.put(
                f"/items/{item_id}", json={"id": item_id, "name": name}
            )
            assert saved.status_code == 200, saved.text

        async def like(pattern: str) -> list[str]:
            return await _names(client, "name", filters=[_is("name", "ilike", pattern)])

        # As written, % is any text and _ any one character.
        assert await like("%100%%") == ["100% Cotton", "1000 Cotton"]
        assert await like("A_1") == ["A_1", "AB1"]
        # After a backslash, each is the character itself, and so is a backslash.
        assert await like("%100\\%%") == ["100% Cotton"]
        assert await like("a\\_1") == ["A_1"]
        assert await like("back\\\\slash") == ["back\\slash"]
        assert await like("%k\\\\%") == ["back\\slash"]

        # A backslash with nothing after it escapes nothing.
        for pattern in ["back\\", "%\\\\\\"]:
            refused = await client.post(
                "/items/rows",
                json={
                    "filters": [_is("name", "ilike", pattern)],
                    "sort": {"field": "name", "descending": False},
                },
            )
            assert refused.status_code == 400, (pattern, refused.text)
            assert "backslash" in refused.json()["detail"]

    tests.with_app(test)


class _Size(enum.Enum):
    SMALL = "small"
    LARGE = "large"


# A list over what the example's items lack: a whole number, a yes or no, a time of
# day, and a choice the database keeps as a type of its own.
_crates = Table(
    "crates",
    MetaData(),
    Column("id", String(15), primary_key=True),
    Column("quantity", Integer),
    Column("is_fragile", Boolean),
    Column("packed_at", Time),
    Column("size", Enum(_Size, name="crate_size", values_callable=enum_values)),
)
_CRATES: list[dict[str, Any]] = [
    {"id": "a", "quantity": 1, "is_fragile": True, "size": _Size.LARGE},
    {"id": "b", "quantity": 2, "is_fragile": False, "size": _Size.SMALL},
    {"id": "c", "quantity": 3, "is_fragile": True, "size": _Size.LARGE},
    {"id": "d", "quantity": 4, "is_fragile": False, "size": _Size.SMALL},
]


class _CrateRow(ApiSchema):
    id: str
    quantity: int
    is_fragile: bool
    packed_at: datetime.time
    size: _Size


async def _crate_ids(
    field: str, filters: list[dict[str, Any]] | None = None, limit: int = 1
) -> list[str]:
    """The crates' ids in the field's order, read to the list's end a page at a time."""
    rows = select_rows(*_crates.columns)
    ids: list[str] = []
    cursor: str | None = None
    for _ in range(10):
        request = RowPageRequest.model_validate(
            {
                "filters": filters or [],
                "sort": {"field": field, "descending": False},
                "cursor": cursor,
                "limit": limit,
            }
        )
        async with RowPageRepo.open() as pages:
            found, cursor = await pages.page(rows, _CrateRow, request)
        ids += [row.id for row in found]
        if cursor is None:
            return ids
    raise AssertionError("The list never ended")


def test_a_list_is_filtered_sorted_and_paged_by_fields_of_any_type() -> None:
    async def test(client: Client) -> None:
        async with engine.begin() as connection:
            await connection.run_sync(_crates.metadata.drop_all)
            await connection.run_sync(_crates.metadata.create_all)
            await connection.execute(
                _crates.insert(),
                [
                    {**crate, "packed_at": datetime.time(12 - crate["quantity"])}
                    for crate in _CRATES
                ],
            )
        try:
            assert await _crate_ids("packedAt") == ["d", "c", "b", "a"]
            # In the order the choices are declared in, and by id within one.
            assert await _crate_ids("size") == ["b", "d", "a", "c"]
            assert await _crate_ids("isFragile") == ["b", "d", "a", "c"]
            assert await _crate_ids("quantity", limit=3) == ["a", "b", "c", "d"]

            assert await _crate_ids("id", [_is("size", "in", ["large"])]) == ["a", "c"]
            assert await _crate_ids("id", [_is("isFragile", "eq", False)]) == ["b", "d"]
            assert await _crate_ids("id", [_is("packedAt", "lt", "09:30")]) == [
                "c",
                "d",
            ]
            # A number that is no whole one compares as it is, and is not rounded.
            assert await _crate_ids("id", [_is("quantity", "gte", 2.2)]) == ["c", "d"]
            assert await _crate_ids("id", [_is("quantity", "lte", 2.0)]) == ["a", "b"]

            for unfit in [
                _is("isFragile", "eq", "yes"),
                _is("isFragile", "in", ["true"]),
                _is("isFragile", "ilike", "%t%"),
                _is("quantity", "eq", "2"),
                _is("quantity", "eq", True),
                _is("quantity", "lt", 2**31),
                _is("size", "eq", "medium"),
                _is("size", "ilike", "%a%"),
                _is("packedAt", "gt", "noon"),
            ]:
                with pytest.raises(RowPageRepo.Refused):
                    await _crate_ids("id", [unfit])
        finally:
            async with engine.begin() as connection:
                await connection.run_sync(_crates.metadata.drop_all)

    tests.with_app(test)
