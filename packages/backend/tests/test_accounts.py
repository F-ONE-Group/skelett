"""How people come by an account, and how accounts are looked after."""

import asyncio
import datetime
import re
from typing import Any

import pytest
from litestar.exceptions import NotFoundException
from litestar.testing import AsyncTestClient
from litestar.types import Message, Receive, Scope, Send
from sqlalchemy import select

from skelett.access import AccessRepo, digest
from skelett.accounts import (
    AccountLink,
    AccountLinkModel,
    AccountPermission,
    Accounts,
    LoginChanged,
)
from skelett.testing import Client, sign_in

from .conftest import tests
from .example.app import access, accounts, app, mailed, told

_PASSWORD = "a password of ten or more"
_ROWS: dict[str, Any] = {"filters": [], "sort": {"field": "login", "descending": False}}


async def _role(name: str, permissions: list[str]) -> str:
    async with AccessRepo.open() as repo:
        role = await access.service(repo).keep_role(name, permissions)
        await repo.commit()
        return role.id


async def _with_password(login: str, password: str = _PASSWORD) -> None:
    """The account, which a test's sign_in made without one, signs in with this."""
    async with AccessRepo.open() as repo:
        account = await repo.account_by_login(login)
        assert account is not None
        await access.service(repo).set_password(account, password, by_its_owner=True)
        await repo.commit()


async def _logins(client: Client) -> list[str]:
    rows = (await client.post("/accounts/rows", json=_ROWS)).json()["rows"]
    return [row["login"] for row in rows]


def test_an_invitation_makes_the_account_once_its_link_is_followed() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        reader = await _role("Reader", ["item.read"])
        await sign_in(client, access, *AccountPermission, login="boss@example.test")
        boss = dict(client.cookies)
        invited = await client.post(
            "/accounts",
            json={"login": " Ann@Example.test", "name": "Ann", "roleIds": [reader]},
        )
        assert invited.status_code == 201, invited.text
        assert invited.json()["login"] == "ann@example.test"
        # The link is mailed, and whoever invited is not told it.
        assert invited.json()["token"] is None
        # Nobody has an account by being invited.
        assert await _logins(client) == ["boss@example.test"]
        open_ones = (await client.get("/accounts/invitations")).json()
        assert [(each["login"], each["roleIds"]) for each in open_ones] == [
            ("ann@example.test", [reader])
        ]
        # Invited again, the first link opens nothing, and one invitation is open.
        await client.post(
            "/accounts",
            json={"login": "ann@example.test", "name": "Ann", "roleIds": [reader]},
        )
        first, link = mailed
        assert (await client.get(f"/account-links/{first.token}")).status_code == 404
        assert len((await client.get("/accounts/invitations")).json()) == 1
        assert (link.purpose, link.login, link.name) == (
            "invitation",
            "ann@example.test",
            "Ann",
        )

        client.cookies.clear()
        credentials = {"login": "ann@example.test", "password": _PASSWORD}
        assert (await client.post("/session", json=credentials)).status_code == 401
        shown = await client.get(f"/account-links/{link.token}")
        assert shown.json() == {
            "purpose": "invitation",
            "login": "ann@example.test",
            "name": "Ann",
            "asksName": False,
            "asksPassword": True,
        }
        none = await client.post(f"/account-links/{link.token}", json={})
        assert (none.status_code, none.json()["extra"][0]["path"]) == (
            400,
            ["password"],
        )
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
        assert (session["name"], session["hasFirstPassword"]) == ("Ann", False)
        assert session["held"] == [{"scope": None, "permissions": ["item.read"]}]
        # The link opens nothing a second time.
        assert (await client.get(f"/account-links/{link.token}")).status_code == 404
        used = await client.post(
            f"/account-links/{link.token}", json={"password": _PASSWORD}
        )
        assert used.status_code == 404
        client.cookies.clear()
        assert (await client.post("/session", json=credentials)).status_code == 200

        # She has an account now, no invitation is open, and she is not invited anew.
        client.cookies.clear()
        for name, value in boss.items():
            client.cookies.set(name, value)
        assert await _logins(client) == ["ann@example.test", "boss@example.test"]
        assert (await client.get("/accounts/invitations")).json() == []
        again = await client.post("/accounts", json={"login": "ANN@example.test"})
        assert again.json()["extra"][0]["path"] == ["login"]

    tests.with_app(test)


def test_an_invited_person_says_their_name_where_the_invitation_has_none() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        await sign_in(client, access, *AccountPermission, login="boss@example.test")
        invited = await client.post("/accounts", json={"login": "ben@example.test"})
        assert invited.json()["name"] is None
        [link] = mailed
        assert link.name is None
        client.cookies.clear()
        shown = (await client.get(f"/account-links/{link.token}")).json()
        assert (shown["name"], shown["asksName"]) == (None, True)
        nameless = await client.post(
            f"/account-links/{link.token}", json={"password": _PASSWORD}
        )
        assert (nameless.status_code, nameless.json()["extra"][0]["path"]) == (
            400,
            ["name"],
        )
        # Refused, the link is still open.
        named = await client.post(
            f"/account-links/{link.token}",
            json={"password": _PASSWORD, "name": " Ben Bauer "},
        )
        assert named.status_code == 200, named.text
        assert (await client.get("/session")).json()["name"] == "Ben Bauer"

    tests.with_app(test)


def test_an_invitation_withdrawn_opens_nothing() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        await sign_in(client, access, *AccountPermission, login="boss@example.test")
        invited = await client.post("/accounts", json={"login": "cy@example.test"})
        path = f"/accounts/invitations/{invited.json()['id']}"
        assert (await client.delete(path)).status_code == 204
        assert (await client.get("/accounts/invitations")).json() == []
        [link] = mailed
        assert (await client.get(f"/account-links/{link.token}")).status_code == 404
        assert (await client.delete(path)).status_code == 404
        # Reading alone withdraws nothing.
        again = await client.post("/accounts", json={"login": "cy@example.test"})
        await sign_in(client, access, AccountPermission.READ, login="r@example.test")
        refused = await client.delete(f"/accounts/invitations/{again.json()['id']}")
        assert refused.status_code == 403
        assert len((await client.get("/accounts/invitations")).json()) == 1

    tests.with_app(test)


def test_who_has_an_account_takes_an_invitation_into_a_scope_and_keeps_the_password() -> (
    None
):
    async def test(client: Client) -> None:
        mailed.clear()
        keeper = await _role("Keeper", ["shelf.read"])
        await sign_in(client, access, login="dee@example.test")
        await _with_password("dee@example.test")
        client.cookies.clear()
        async with AccessRepo.open() as repo:
            to_a = await accounts.invite(
                repo, "Dee@example.test", role_ids=[keeper], scope="a"
            )
            to_b = await accounts.invite(
                repo, "dee@example.test", role_ids=[keeper], scope="b"
            )
            again_to_b = await accounts.invite(
                repo, "dee@example.test", role_ids=[keeper], scope="b"
            )
            # What gives roles in a scope is listed by the scope, and not everywhere.
            assert [each.scope for each in await accounts.invitations(repo, "a")] == [
                "a"
            ]
            assert await accounts.invitations(repo) == []
            await repo.commit()
        # One open invitation in each scope: a newer one replaces that of its scope.
        assert (await client.get(f"/account-links/{to_b.token}")).status_code == 404
        shown = (await client.get(f"/account-links/{to_a.token}")).json()
        assert (shown["name"], shown["asksName"], shown["asksPassword"]) == (
            "Dee",
            False,
            False,
        )
        taken = await client.post(f"/account-links/{to_a.token}", json={})
        # Nothing was chosen, so nobody is signed in by it.
        assert taken.status_code == 204
        assert (await client.get("/session")).status_code == 401
        await client.post(f"/account-links/{again_to_b.token}", json={})
        credentials = {"login": "dee@example.test", "password": _PASSWORD}
        assert (await client.post("/session", json=credentials)).status_code == 200
        held = (await client.get("/session")).json()["held"]
        scoped = sorted(
            (each["scope"], each["permissions"]) for each in held if each["scope"]
        )
        assert scoped == [("a", ["shelf.read"]), ("b", ["shelf.read"])]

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
        assert (link.purpose, link.login, link.name) == (
            "password",
            "ann@example.test",
            "Ann",
        )

        # A link that has run out opens nothing.
        tests.later(3 * 24 * 3600 + 1)
        assert (await client.get(f"/account-links/{link.token}")).status_code == 404
        await client.post("/account-links", json={"login": "ann@example.test"})
        link = mailed[-1]
        shown = (await client.get(f"/account-links/{link.token}")).json()
        assert (shown["asksName"], shown["asksPassword"]) == (False, True)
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


def test_signing_up_makes_the_account_once_the_link_is_followed() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        asked = {"login": "New@example.test", "name": "Nora New"}
        assert (
            await client.post("/account-links/sign-up", json=asked)
        ).status_code == 204
        [link] = mailed
        assert (link.purpose, link.login) == ("sign_up", "new@example.test")
        async with AccessRepo.open() as repo:
            assert await repo.account_by_login("new@example.test") is None
        await client.post(f"/account-links/{link.token}", json={"password": _PASSWORD})
        session = (await client.get("/session")).json()
        assert (session["name"], session["held"]) == ("Nora New", [])
        client.cookies.clear()

        # Signing up again with a login that has an account says nothing of it, and
        # mails its owner a link to a new password.
        assert (
            await client.post("/account-links/sign-up", json=asked)
        ).status_code == 204
        assert mailed[-1].purpose == "password"

    tests.with_app(test)


def test_a_sign_up_is_for_an_address_that_is_nobody_s_and_does_what_the_app_adds() -> (
    None
):
    async def test(client: Client) -> None:
        mailed.clear()
        await sign_in(client, access, *AccountPermission, login="boss@example.test")
        await client.post("/accounts", json={"login": "eve@example.test", "name": "E"})
        [invitation] = mailed
        client.cookies.clear()
        # She signs up as well, for a shelf, which the app's own route would keep in
        # the link, and then follows the invitation first.
        async with AccessRepo.open() as repo:
            sign_up = await accounts.link(
                repo, "sign_up", "eve@example.test", name="Eve", data={"shelf": "c"}
            )
            other = await accounts.link(
                repo, "sign_up", "fay@example.test", name="Fay", data={"shelf": "c"}
            )
            await repo.commit()
        assert sign_up.data == {"shelf": "c"}
        await client.post(
            f"/account-links/{invitation.token}", json={"password": _PASSWORD}
        )
        client.cookies.clear()
        # The address is an account's by now: the sign-up's link makes no second one.
        assert (await client.get(f"/account-links/{sign_up.token}")).status_code == 404
        late = await client.post(
            f"/account-links/{sign_up.token}", json={"password": _PASSWORD}
        )
        assert late.status_code == 404

        await client.post(f"/account-links/{other.token}", json={"password": _PASSWORD})
        held = (await client.get("/session")).json()["held"]
        assert held == [{"scope": "c", "permissions": ["shelf.read"]}]

    tests.with_app(test)


def test_an_app_s_own_link_lasts_as_long_as_it_says_and_is_followed_once() -> None:
    async def test(_: Client) -> None:
        # An app that mails from operations of its own gives no send.
        links = Accounts(access)
        async with AccessRepo.open() as repo:
            short = await links.link(
                repo,
                "sign_up",
                "kim@example.test",
                name="Kim",
                lifetime=datetime.timedelta(hours=1),
            )
            usual = await links.link(repo, "sign_up", "lee@example.test", name="Lee")
            await repo.commit()
        tests.later(3601)
        async with AccessRepo.open() as repo:
            with pytest.raises(NotFoundException):
                await links.open_link(repo, short.token)
            found = (await links.open_link(repo, usual.token))[0]
            assert found.login == "lee@example.test"

        async def follow() -> str:
            async with AccessRepo.open() as repo:
                try:
                    await links.follow(repo, usual.token, password=_PASSWORD)
                except NotFoundException:
                    return "used"
                await repo.commit()
                return "followed"

        # Followed twice at once, it makes one account, and the other finds it used.
        assert sorted(await asyncio.gather(follow(), follow())) == ["followed", "used"]
        async with AccessRepo.open() as repo:
            assert await repo.account_by_login("lee@example.test") is not None

    tests.with_app(test)


def test_a_new_login_is_the_account_s_once_its_address_followed_the_link() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        told.clear()
        await sign_in(client, access, login="gus@example.test")
        await _with_password("gus@example.test")
        await sign_in(AsyncTestClient(app=app), access, login="taken@example.test")

        wrong = await client.post(
            "/account-links/login",
            json={"login": "gustav@example.test", "password": "not his password"},
        )
        assert (wrong.status_code, wrong.json()["extra"][0]["path"]) == (
            400,
            ["password"],
        )
        same = await client.post(
            "/account-links/login",
            json={"login": "GUS@example.test", "password": _PASSWORD},
        )
        assert same.json()["extra"][0]["path"] == ["login"]
        assert mailed == []

        # Another account's address is asked for like any other, and its link opens
        # nothing: nothing here tells who has an account.
        for login in ("taken@example.test", "g@example.test", "Gustav@example.test"):
            asked = await client.post(
                "/account-links/login", json={"login": login, "password": _PASSWORD}
            )
            assert asked.status_code == 204, asked.text
        to_taken, to_other, link = mailed
        assert (link.purpose, link.login, link.name) == (
            "login",
            "gustav@example.test",
            "Gus",
        )
        assert (await client.get(f"/account-links/{to_taken.token}")).status_code == 404

        # Until the link is followed he signs in as before.
        anyone = AsyncTestClient(app=app)
        async with anyone:
            old = {"login": "gus@example.test", "password": _PASSWORD}
            new = {"login": "gustav@example.test", "password": _PASSWORD}
            assert (await anyone.post("/session", json=new)).status_code == 401
            shown = (await anyone.get(f"/account-links/{link.token}")).json()
            assert (shown["purpose"], shown["login"], shown["asksPassword"]) == (
                "login",
                "gustav@example.test",
                False,
            )
            followed = await anyone.post(f"/account-links/{link.token}", json={})
            assert followed.status_code == 204
            assert (await anyone.get("/session")).status_code == 401
            assert (await anyone.post("/session", json=old)).status_code == 401
            assert (await anyone.post("/session", json=new)).status_code == 200
        # He stays signed in where he was, the address before is told, and the
        # other address he asked for is his no more to take.
        assert (await client.get("/session")).json()["login"] == "gustav@example.test"
        assert told == [LoginChanged("gus@example.test", "gustav@example.test", "Gus")]
        assert (await client.get(f"/account-links/{to_other.token}")).status_code == 404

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

            # Whoever looks after people mails her a link to a password.
            sent = await client.post(f"{path}/link")
            # Mailed, and told to nobody: not to whoever asked for it either.
            assert (sent.status_code, sent.json()) == (200, {"token": None})
            [link] = mailed
            assert (link.purpose, link.login) == ("password", "ann@example.test")

            # Locked: signed out at once, and no link is mailed or followed.
            locked = {"name": "Ann A.", "isLocked": True, "roleIds": kept}
            assert (await client.put(path, json=locked)).json()["isLocked"] is True
            assert (await ann.get("/session")).status_code == 401
            assert (await client.get(f"/account-links/{link.token}")).status_code == 404
            assert (await client.post(f"{path}/link")).status_code == 400
            await client.post("/account-links", json={"login": "ann@example.test"})
            assert len(mailed) == 1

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


def test_an_app_with_nothing_to_mail_with_hands_a_link_to_who_looks_after_people(
    caplog: pytest.LogCaptureFixture,
) -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        send, accounts.send, accounts.hand_over = accounts.send, None, True
        try:
            await sign_in(client, access, *AccountPermission, login="boss@example.test")
            boss = dict(client.cookies)
            invited = await client.post(
                "/accounts", json={"login": "ann@example.test", "name": "Ann"}
            )
            token = invited.json()["token"]
            # The list of who is invited tells it to nobody, later.
            [listed] = (await client.get("/accounts/invitations")).json()
            assert listed["token"] is None

            # The link she is passed is the one a mail would have had.
            client.cookies.clear()
            followed = await client.post(
                f"/account-links/{token}", json={"password": _PASSWORD}
            )
            assert followed.status_code == 200, followed.text
            ann = followed.json()["accountId"]

            # A link to a new password, asked for by who looks after people.
            client.cookies.clear()
            client.cookies.update(boss)
            handed = (await client.post(f"/accounts/{ann}/link")).json()["token"]
            link = (await client.get(f"/account-links/{handed}")).json()
            assert (link["purpose"], link["login"]) == ("password", "ann@example.test")

            # Asked for signed out, a link is told to nobody: or anybody could take
            # an account by asking for its link.
            client.cookies.clear()
            asked = await client.post(
                "/account-links", json={"login": "ann@example.test"}
            )
            assert (asked.status_code, asked.content) == (204, b"")
            # Nor is one to a new address told to who asks for it, signed in as they
            # are: following it is what shows the address to be theirs.
            assert followed.cookies
            client.cookies.update(dict(followed.cookies))
            new = await client.post(
                "/account-links/login",
                json={"login": "ann@new.example.test", "password": _PASSWORD},
            )
            assert (new.status_code, new.content) == (204, b"")
            assert mailed == []
            # The app's log says that such a link was made, and has no link's token.
            logged = " ".join(
                record.getMessage()
                for record in caplog.records
                if record.name.startswith("skelett.")
            )
            assert "ann@example.test (password)" in logged
            async with AccessRepo.open() as repo:
                links = set(
                    await repo.session.scalars(select(AccountLinkModel.token_hash))
                )
            words = re.findall(r"(?<![\w-])[\w-]{40}(?![\w-])", logged)
            assert not any(digest(word) in links for word in words)
        finally:
            accounts.send, accounts.hand_over = send, False

    tests.with_app(test)


def test_looking_after_people_is_held_everywhere_or_not_at_all() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        admin = await _role("Admin", ["*"])
        ann = await sign_in(AsyncTestClient(app=app), access, login="ann@example.test")
        # Held on one shelf, and asked of the shelf: the example's requests are about
        # the shelf their query names.
        me = await sign_in(
            client, access, *AccountPermission, scope="a", login="me@example.test"
        )
        save = {"name": "Me", "isLocked": False, "roleIds": [admin]}
        for answer in [
            await client.post("/accounts/rows?shelf=a", json=_ROWS),
            await client.get("/accounts/roles?shelf=a"),
            await client.get("/accounts/invitations?shelf=a"),
            await client.get(f"/accounts/{ann.account_id}?shelf=a"),
            await client.post("/accounts?shelf=a", json={"login": "x@example.test"}),
            await client.delete("/accounts/invitations/alnk_none?shelf=a"),
            await client.put(f"/accounts/{me.account_id}?shelf=a", json=save),
            await client.put(
                f"/accounts/{ann.account_id}?shelf=a", json={**save, "isLocked": True}
            ),
            await client.post(f"/accounts/{ann.account_id}/link?shelf=a"),
        ]:
            assert (answer.status_code, answer.json()["code"]) == (403, "not_allowed")
        assert mailed == []
        assert (await client.get("/session")).json()["held"] == [
            {"scope": "a", "permissions": ["account.read", "account.manage"]}
        ]

    tests.with_app(test)


def test_a_new_password_closes_the_links_mailed_before_it() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        await sign_in(client, access, login="ann@example.test")
        await _with_password("ann@example.test")

        async def asks_for_another_address(password: str) -> AccountLink:
            asked = await client.post(
                "/account-links/login",
                json={"login": "other@example.test", "password": password},
            )
            assert asked.status_code == 204, asked.text
            return mailed[-1]

        async def opens_nothing(link: AccountLink) -> None:
            path = f"/account-links/{link.token}"
            assert (await client.get(path)).status_code == 404
            assert (await client.post(path, json={})).status_code == 404

        # Whoever asked as her for another address to sign in with does not take it
        # once she has chosen a new password: signed in,
        to_other = await asks_for_another_address(_PASSWORD)
        newer = "a newer password of hers"
        changed = await client.put(
            "/session/password", json={"current": _PASSWORD, "new": newer}
        )
        assert changed.status_code == 204
        await opens_nothing(to_other)

        # or by a link mailed to her.
        to_other = await asks_for_another_address(newer)
        client.cookies.clear()
        await client.post("/account-links", json={"login": "ann@example.test"})
        chosen = await client.post(
            f"/account-links/{mailed[-1].token}", json={"password": _PASSWORD}
        )
        assert chosen.status_code == 200
        await opens_nothing(to_other)
        assert (await client.get("/session")).json()["login"] == "ann@example.test"

    tests.with_app(test)


def test_a_link_to_a_password_opens_nothing_once_its_address_is_the_account_s_no_more() -> (
    None
):
    async def test(client: Client) -> None:
        mailed.clear()
        await sign_in(client, access, login="ann@old.example.test")
        await _with_password("ann@old.example.test")
        # Anybody asks for a link to her password, which is mailed to her address.
        await client.post("/account-links", json={"login": "ann@old.example.test"})
        to_old = mailed[-1]
        assert (await client.get(f"/account-links/{to_old.token}")).status_code == 200

        asked = await client.post(
            "/account-links/login",
            json={"login": "ann@new.example.test", "password": _PASSWORD},
        )
        assert asked.status_code == 204
        moved = await client.post(f"/account-links/{mailed[-1].token}", json={})
        assert moved.status_code == 204

        # Whoever reads the address she left chooses no password of hers.
        client.cookies.clear()
        assert (await client.get(f"/account-links/{to_old.token}")).status_code == 404
        taken = await client.post(
            f"/account-links/{to_old.token}", json={"password": "the old mailbox's"}
        )
        assert taken.status_code == 404
        new = {"login": "ann@new.example.test", "password": _PASSWORD}
        assert (await client.post("/session", json=new)).status_code == 200

    tests.with_app(test)


def test_a_role_that_is_none_is_refused_and_somebody_keeps_looking_after_people() -> (
    None
):
    async def test(client: Client) -> None:
        mailed.clear()
        boss = await sign_in(
            client, access, *AccountPermission, login="boss@example.test"
        )
        path = f"/accounts/{boss.account_id}"
        held = (await client.get(path)).json()["roleIds"]
        save = {"name": "Boss", "isLocked": False}

        unknown = await client.put(path, json={**save, "roleIds": [*held, "role_none"]})
        assert (unknown.status_code, unknown.json()["extra"][0]["path"]) == (
            400,
            ["roleIds"],
        )
        invited = await client.post(
            "/accounts", json={"login": "bob@example.test", "roleIds": ["role_none"]}
        )
        assert (invited.status_code, invited.json()["extra"][0]["path"]) == (
            400,
            ["roleIds"],
        )
        assert mailed == []
        assert (await client.get("/accounts/invitations")).json() == []

        # The only one who looks after people keeps doing so,
        last = await client.put(path, json={**save, "roleIds": []})
        assert (last.status_code, last.json()["extra"][0]["path"]) == (400, ["roleIds"])
        assert (await client.get("/accounts/roles")).status_code == 200
        # beside one who is locked too,
        other = AsyncTestClient(app=app)
        second = await sign_in(
            other, access, *AccountPermission, login="second@example.test"
        )
        locked = await client.put(
            f"/accounts/{second.account_id}",
            json={"name": "Second", "isLocked": True, "roleIds": held},
        )
        assert locked.json()["isLocked"] is True
        last = await client.put(path, json={**save, "roleIds": []})
        assert last.status_code == 400
        # and gives it up once somebody else does.
        unlocked = await client.put(
            f"/accounts/{second.account_id}",
            json={"name": "Second", "isLocked": False, "roleIds": held},
        )
        assert unlocked.json()["isLocked"] is False
        given_up = await client.put(path, json={**save, "roleIds": []})
        assert (given_up.status_code, given_up.json()["roleIds"]) == (200, [])
        assert (await client.get("/accounts/roles")).status_code == 403

    tests.with_app(test)


def test_asking_for_a_link_is_answered_before_it_is_mailed() -> None:
    async def test(client: Client) -> None:
        await sign_in(AsyncTestClient(app=app), access, login="ann@example.test")
        happened: list[str] = []

        async def mail(link: AccountLink) -> None:
            happened.append(f"mailed {link.purpose}")

        async def answering(scope: Scope, receive: Receive, send: Send) -> None:
            async def noted(message: Message) -> None:
                await send(message)
                if message["type"] == "http.response.body":
                    happened.append("answered")

            await app(scope, receive, noted)

        # However long the mail takes, the answer does not wait for it: or its time
        # would tell who has an account.
        send, accounts.send = accounts.send, mail
        try:
            async with AsyncTestClient(app=answering) as anyone:
                for path, asked in [
                    ("/account-links", {"login": "ann@example.test"}),
                    (
                        "/account-links/sign-up",
                        {"login": "n@example.test", "name": "N"},
                    ),
                ]:
                    happened.clear()
                    assert (await anyone.post(path, json=asked)).status_code == 204
                    assert happened[0] == "answered" and len(happened) == 2, happened
        finally:
            accounts.send = send

    tests.with_app(test)


def test_an_address_is_kept_as_written_but_for_its_case() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        await sign_in(client, access, *AccountPermission, login="boss@example.test")
        invited = await client.post(
            "/accounts", json={"login": "Hans@Straße.example.test", "name": "Hans"}
        )
        assert invited.status_code == 201, invited.text
        # Not strasse, which is another address.
        assert mailed[-1].login == "hans@straße.example.test"
        client.cookies.clear()
        followed = await client.post(
            f"/account-links/{mailed[-1].token}", json={"password": _PASSWORD}
        )
        assert followed.json()["login"] == "hans@straße.example.test"
        client.cookies.clear()
        signed_in = await client.post(
            "/session",
            json={"login": "HANS@STRAßE.example.test", "password": _PASSWORD},
        )
        assert signed_in.status_code == 200

    tests.with_app(test)
