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

    tests.with_app(test)
