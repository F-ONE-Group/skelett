"""How people come by an account, and how accounts are looked after."""

from typing import Any

from litestar.testing import AsyncTestClient

from skelett.access import AccessRepo
from skelett.accounts import AccountPermission
from skelett.testing import Client, sign_in

from .conftest import tests
from .example.app import access, app, mailed

_PASSWORD = "a password of ten or more"
_ROWS: dict[str, Any] = {"filters": [], "sort": {"field": "login", "descending": False}}


async def _role(name: str, permissions: list[str]) -> str:
    async with AccessRepo.open() as repo:
        role = await access.service(repo).keep_role(name, permissions)
        await repo.commit()
        return role.id


def test_an_invited_person_chooses_a_password_by_the_link_and_is_signed_in() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        reader = await _role("Reader", ["item.read"])
        await sign_in(client, access, *AccountPermission, login="boss@example.test")
        invited = await client.post(
            "/accounts",
            json={"login": " Ann@Example.test", "name": "Ann", "roleIds": [reader]},
        )
        assert invited.status_code == 201, invited.text
        assert invited.json()["hasPassword"] is False
        assert invited.json()["roleIds"] == [reader]
        # Once for one login, said on its field.
        again = await client.post(
            "/accounts", json={"login": "ann@example.test", "name": "Ann"}
        )
        assert again.json()["extra"][0]["path"] == ["login"]
        rows = (await client.post("/accounts/rows", json=_ROWS)).json()["rows"]
        assert [row["login"] for row in rows] == [
            "ann@example.test",
            "boss@example.test",
        ]

        [link] = mailed
        assert (link.purpose, link.login, link.name) == (
            "invitation",
            "ann@example.test",
            "Ann",
        )
        client.cookies.clear()
        # Without a password she cannot sign in yet.
        credentials = {"login": "ann@example.test", "password": _PASSWORD}
        assert (await client.post("/session", json=credentials)).status_code == 401
        shown = await client.get(f"/account-links/{link.token}")
        assert shown.json() == {
            "purpose": "invitation",
            "login": "ann@example.test",
            "name": "Ann",
        }
        short = await client.post(
            f"/account-links/{link.token}", json={"password": "short"}
        )
        assert short.json()["extra"][0]["path"] == ["password"]
        chosen = await client.post(
            f"/account-links/{link.token}", json={"password": _PASSWORD}
        )
        assert chosen.status_code == 200, chosen.text
        # Signed in, with her own password and what her role holds.
        session = (await client.get("/session")).json()
        assert session["hasFirstPassword"] is False
        assert session["held"] == [{"scope": None, "permissions": ["item.read"]}]
        # The link opens nothing a second time.
        assert (await client.get(f"/account-links/{link.token}")).status_code == 404
        used = await client.post(
            f"/account-links/{link.token}", json={"password": _PASSWORD}
        )
        assert used.status_code == 404
        client.cookies.clear()
        assert (await client.post("/session", json=credentials)).status_code == 200

    tests.with_app(test)


def test_a_forgotten_password_is_chosen_anew_and_nothing_tells_who_has_an_account() -> (
    None
):
    async def test(client: Client) -> None:
        mailed.clear()
        await sign_in(client, access, login="ann@example.test")
        elsewhere = dict(client.cookies)
        client.cookies.clear()

        nobody = await client.post("/account-links", json={"login": "no@example.test"})
        hers = await client.post("/account-links", json={"login": "ANN@example.test"})
        assert (nobody.status_code, hers.status_code) == (204, 204)
        [first] = mailed
        # A second link takes the first one's place.
        await client.post("/account-links", json={"login": "ann@example.test"})
        assert (await client.get(f"/account-links/{first.token}")).status_code == 404
        link = mailed[-1]
        assert link.purpose == "password"

        # A link that has run out opens nothing.
        tests.later(3 * 24 * 3600 + 1)
        assert (await client.get(f"/account-links/{link.token}")).status_code == 404
        await client.post("/account-links", json={"login": "ann@example.test"})
        link = mailed[-1]
        chosen = await client.post(
            f"/account-links/{link.token}", json={"password": _PASSWORD}
        )
        assert chosen.status_code == 200
        # Whoever was signed in as her before is signed out.
        client.cookies.clear()
        for name, value in elsewhere.items():
            client.cookies.set(name, value)
        assert (await client.get("/session")).status_code == 401

        # Asked for too often from one address, the next waits.
        answers = [
            (
                await client.post("/account-links", json={"login": "x@y.test"})
            ).status_code
            for _ in range(5)
        ]
        assert answers[-1] == 429

    tests.with_app(test)


def test_signing_up_makes_an_account_that_is_its_owner_s_by_the_link() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        asked = {"login": "new@example.test", "name": "Nora New"}
        assert (
            await client.post("/account-links/sign-up", json=asked)
        ).status_code == 204
        [link] = mailed
        assert link.purpose == "sign_up"
        await client.post(f"/account-links/{link.token}", json={"password": _PASSWORD})
        assert (await client.get("/session")).json()["name"] == "Nora New"
        client.cookies.clear()

        # Signing up again with a login that has an account says nothing of it, and
        # mails its owner a link to a new password.
        assert (
            await client.post("/account-links/sign-up", json=asked)
        ).status_code == 204
        assert mailed[-1].purpose == "password"

    tests.with_app(test)


def test_roles_are_given_and_taken_and_a_locked_account_is_out() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        reader = await _role("Reader", ["item.read"])
        writer = await _role("Writer", ["item.write"])
        ann = AsyncTestClient(app=app)
        async with ann:
            me = await sign_in(ann, access, login="ann@example.test")
            boss = await sign_in(
                client, access, *AccountPermission, login="boss@example.test"
            )
            roles = (await client.get("/accounts/roles")).json()
            assert {"Reader", "Writer"} <= {role["name"] for role in roles}

            path = f"/accounts/{me.account_id}"
            account = (await client.get(path)).json()
            kept = account["roleIds"]
            saved = await client.put(
                path,
                json={"name": "Ann A.", "isLocked": False, "roleIds": [*kept, reader]},
            )
            assert set(saved.json()["roleIds"]) == {*kept, reader}
            saved = await client.put(
                path,
                json={"name": "Ann A.", "isLocked": False, "roleIds": [*kept, writer]},
            )
            assert set(saved.json()["roleIds"]) == {*kept, writer}
            held = (await ann.get("/session")).json()["held"][0]["permissions"]
            assert (held, (await ann.get("/session")).json()["name"]) == (
                ["item.write"],
                "Ann A.",
            )

            # Locked: signed out at once, and no link is mailed or followed.
            locked = {"name": "Ann A.", "isLocked": True, "roleIds": kept}
            assert (await client.put(path, json=locked)).json()["isLocked"] is True
            assert (await ann.get("/session")).status_code == 401
            assert (await client.post(f"{path}/link")).status_code == 400
            await client.post("/account-links", json={"login": "ann@example.test"})
            assert mailed == []

            # Nobody locks themselves out.
            own = await client.put(
                f"/accounts/{boss.account_id}",
                json={"name": "Boss", "isLocked": True, "roleIds": []},
            )
            assert own.json()["extra"][0]["path"] == ["isLocked"]

            # Reading alone changes nobody.
            await sign_in(
                client, access, AccountPermission.READ, login="r@example.test"
            )
            assert (await client.get(path)).status_code == 200
            refused = await client.put(path, json={**locked, "isLocked": False})
            assert (refused.status_code, refused.json()["code"]) == (403, "not_allowed")

    tests.with_app(test)
