"""A customer, end to end: what each person may do to it, and what is kept of it."""

from typing import Any

from skelett.testing import Client, sign_in

from config.access import access
from datatypes.permissions import CustomerPermission

from .conftest import tests

_ID = "cust_aaaaaaaaaa"
_CUSTOMER = {"id": _ID, "name": "Huber Logistik", "creditLimit": "5000.00"}
_ROWS: dict[str, Any] = {"filters": [], "sort": {"field": "name", "descending": False}}


def test_a_customer_is_saved_listed_changed_and_removed_with_its_history() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, *CustomerPermission)
        saved = await client.put(f"/api/customers/{_ID}", json=_CUSTOMER)
        assert saved.status_code == 200, saved.text
        rows = (await client.post("/api/customers/rows", json=_ROWS)).json()["rows"]
        assert [row["name"] for row in rows] == ["Huber Logistik"]

        # Nobody to send a statement to, said in the operation's own words.
        refused = await client.post(f"/api/customers/{_ID}/statement")
        assert refused.status_code == 400
        assert "no contact" in refused.json()["detail"]
        changed = await client.put(
            f"/api/customers/{_ID}", json={**saved.json(), "contact": "Anna Huber"}
        )
        assert changed.json()["revision"] == 2
        assert (await client.post(f"/api/customers/{_ID}/statement")).status_code == 204
        # The first reader's copy is stale now.
        stale = await client.put(f"/api/customers/{_ID}", json=saved.json())
        assert (stale.status_code, stale.json()["code"]) == (409, "stale")

        history = (await client.get(f"/api/customers/{_ID}/history")).json()
        assert [entry["event"] for entry in history] == [
            "customer.statement_sent",
            "customer.updated",
            "customer.created",
        ]
        assert history[1]["changes"] == {"contact": {"old": None, "new": "Anna Huber"}}

        assert (await client.delete(f"/api/customers/{_ID}")).status_code == 204
        assert (await client.get(f"/api/customers/{_ID}")).status_code == 404

    tests.with_app(test)


def test_a_save_of_a_customer_removed_since_it_was_read_does_not_make_it_again() -> (
    None
):
    async def test(client: Client) -> None:
        await sign_in(client, access, *CustomerPermission)
        # A new customer's page read none, and says so.
        made = await client.put(
            f"/api/customers/{_ID}", json={**_CUSTOMER, "revision": None}
        )
        assert made.status_code == 200, made.text
        opened = made.json()
        assert opened["revision"] == 1

        # Its first save sent twice finds the customer stored.
        twice = await client.put(
            f"/api/customers/{_ID}", json={**_CUSTOMER, "revision": None}
        )
        assert (twice.status_code, twice.json()["code"]) == (409, "stale")

        # Somebody else removes it while this page has it open.
        assert (await client.delete(f"/api/customers/{_ID}")).status_code == 204
        late = await client.put(
            f"/api/customers/{_ID}", json={**opened, "city": "Graz"}
        )
        assert (late.status_code, late.json()["code"]) == (409, "stale")
        assert (await client.get(f"/api/customers/{_ID}")).status_code == 404
        history = (await client.get(f"/api/customers/{_ID}/history")).json()
        assert [entry["event"] for entry in history] == [
            "customer.deleted",
            "customer.created",
        ]

    tests.with_app(test)


def test_a_customer_is_stored_under_a_customer_s_id_and_no_other() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, *CustomerPermission)
        for no_id in ["cust_" + "a" * 20, "cust_aaaa", "acct_zzzzzzzzzz"]:
            refused = await client.put(
                f"/api/customers/{no_id}", json={**_CUSTOMER, "id": no_id}
            )
            assert refused.status_code == 404, (no_id, refused.text)
        rows = (await client.post("/api/customers/rows", json=_ROWS)).json()["rows"]
        assert rows == []

    tests.with_app(test)


def test_a_viewer_reads_and_changes_nothing() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, *CustomerPermission, login="admin@example.test")
        await client.put(f"/api/customers/{_ID}", json=_CUSTOMER)

        await sign_in(client, access, CustomerPermission.READ)
        assert (await client.get(f"/api/customers/{_ID}")).status_code == 200
        for refused in [
            await client.put(f"/api/customers/{_ID}", json=_CUSTOMER),
            await client.delete(f"/api/customers/{_ID}"),
            await client.post(f"/api/customers/{_ID}/statement"),
        ]:
            assert (refused.status_code, refused.json()["code"]) == (403, "not_allowed")

        client.cookies.clear()
        assert (await client.get(f"/api/customers/{_ID}")).status_code == 401
        assert (await client.get("/api/health")).status_code == 200

    tests.with_app(test)


def test_what_a_form_sent_wrong_comes_back_on_its_fields() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, *CustomerPermission)
        refused = await client.put(
            f"/api/customers/{_ID}",
            json={**_CUSTOMER, "name": "", "creditLimit": "-1"},
        )
        assert refused.status_code == 400
        issues = {issue["path"][0]: issue["code"] for issue in refused.json()["extra"]}
        assert issues == {"name": "required", "creditLimit": "at_least"}
        # A rule of the operation's own, on the field as the form names it.
        refused = await client.put(
            f"/api/customers/{_ID}", json={**_CUSTOMER, "isActive": False}
        )
        assert refused.json()["extra"][0]["path"] == ["creditLimit"]

        # A name of nothing but spaces is no name, and none is stored.
        blank = await client.put(
            f"/api/customers/{_ID}", json={**_CUSTOMER, "name": " "}
        )
        assert blank.status_code == 400, blank.text
        assert blank.json()["extra"] == [
            {"path": ["name"], "message": "Required", "code": "required"}
        ]
        assert (await client.get(f"/api/customers/{_ID}")).status_code == 404
        # The spaces around a name are not part of it.
        saved = await client.put(
            f"/api/customers/{_ID}", json={**_CUSTOMER, "name": " Huber Logistik "}
        )
        assert saved.json()["name"] == "Huber Logistik"

    tests.with_app(test)
