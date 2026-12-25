"""A list's pages, as a grid asks for them."""

from typing import Any

from skelett.testing import Client, sign_in

from .conftest import tests
from .example.app import ItemPermission, access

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


def test_a_request_the_list_cannot_answer_is_refused() -> None:
    async def test(client: Client) -> None:
        await _fill(client)
        requests: list[dict[str, Any]] = [
            {"filters": [], "sort": {"field": "revision", "descending": False}},
            {
                "filters": [_is("dueOn", "gt", "soon")],
                "sort": {"field": "name", "descending": False},
            },
            {
                "filters": [],
                "sort": {"field": "name", "descending": False},
                "cursor": "not-a-cursor",
            },
        ]
        for request in requests:
            refused = await client.post("/items/rows", json=request)
            assert refused.status_code == 400, refused.text
            assert refused.json()["detail"]

    tests.with_app(test)
