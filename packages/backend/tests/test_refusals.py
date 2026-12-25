"""How the API refuses a request, as the pages read it."""

import pytest
from sqlalchemy.orm.exc import StaleDataError

from skelett.database import BaseRepo
from skelett.testing import Client, sign_in

from .conftest import tests
from .example.app import ItemPermission, access
from .example.models import ItemModel

_ITEM = {"id": "item_aaaaaaaaaa", "name": "Pallet", "price": "12.50"}


def test_a_record_is_saved_and_read_in_camel_case() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.READ, ItemPermission.WRITE)
        saved = await client.put(
            "/items/item_aaaaaaaaaa", json={**_ITEM, "dueOn": "2027-01-31"}
        )
        assert saved.status_code == 200, saved.text
        read = (await client.get("/items/item_aaaaaaaaaa")).json()
        assert read["dueOn"] == "2027-01-31"
        assert read["revision"] == 1

    tests.with_app(test)


def test_what_a_schema_refuses_is_worded_for_a_person_on_its_field() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.READ, ItemPermission.WRITE)
        refused = await client.put(
            "/items/item_aaaaaaaaaa",
            json={**_ITEM, "name": "", "dueOn": "soon", "note": "n" * 201},
        )
        assert refused.status_code == 400
        body = refused.json()
        assert body["code"] == "refused"
        assert body["detail"] == "What was entered is not accepted as it is."
        assert sorted(body["extra"], key=lambda issue: issue["path"]) == [
            {"path": ["dueOn"], "message": "A date", "code": "date"},
            {"path": ["name"], "message": "Required", "code": "required"},
            {
                "path": ["note"],
                "message": "At most 200 characters",
                "code": "at_most_characters",
                "count": "200",
            },
        ]

    tests.with_app(test)


def test_an_operation_refuses_in_its_own_words_on_a_field() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.READ, ItemPermission.WRITE)
        refused = await client.put(
            "/items/item_aaaaaaaaaa", json={**_ITEM, "name": "Forbidden"}
        )
        assert refused.status_code == 400
        assert refused.json() == {
            "status_code": 400,
            "detail": "Not as it is.",
            "extra": [{"path": ["name"], "message": "Taken by the house"}],
        }

    tests.with_app(test)


def test_the_second_of_two_who_opened_a_record_is_told_and_overwrites_nothing() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.READ, ItemPermission.WRITE)
        await client.put("/items/item_aaaaaaaaaa", json=_ITEM)
        opened = (await client.get("/items/item_aaaaaaaaaa")).json()

        first = await client.put(
            "/items/item_aaaaaaaaaa", json={**opened, "note": "The first's"}
        )
        assert first.status_code == 200, first.text
        assert first.json()["revision"] == 2

        second = await client.put(
            "/items/item_aaaaaaaaaa", json={**opened, "note": "The second's"}
        )
        assert second.status_code == 409
        assert second.json()["code"] == "stale"
        assert (await client.get("/items/item_aaaaaaaaaa")).json()[
            "note"
        ] == "The first's"

        # With the record as it is now, the second's save goes through.
        again = await client.put(
            "/items/item_aaaaaaaaaa", json={**first.json(), "note": "The second's"}
        )
        assert again.status_code == 200, again.text
        assert again.json()["revision"] == 3

    tests.with_app(test)


def test_a_save_overtaken_between_its_read_and_its_write_is_refused() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.READ, ItemPermission.WRITE)
        await client.put("/items/item_aaaaaaaaaa", json=_ITEM)
        async with BaseRepo.open() as slow, BaseRepo.open() as fast:
            mine = await slow.session.get_one(ItemModel, "item_aaaaaaaaaa")
            theirs = await fast.session.get_one(ItemModel, "item_aaaaaaaaaa")
            theirs.note = "Theirs"
            await fast.commit()
            mine.note = "Mine"
            with pytest.raises(StaleDataError):
                await slow.commit()
        assert (await client.get("/items/item_aaaaaaaaaa")).json()["note"] == "Theirs"

    tests.with_app(test)


def test_a_name_another_record_has_conflicts() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.READ, ItemPermission.WRITE)
        await client.put("/items/item_aaaaaaaaaa", json=_ITEM)
        taken = await client.put(
            "/items/item_bbbbbbbbbb", json={**_ITEM, "id": "item_bbbbbbbbbb"}
        )
        assert taken.status_code == 409
        assert taken.json()["detail"] == "Conflicts with stored data"

    tests.with_app(test)
