"""Who is calling, and what they may do."""

import datetime
from typing import Any

import pytest
from litestar import Litestar, get
from litestar.exceptions import ImproperlyConfiguredException
from litestar.openapi import OpenAPIConfig
from litestar.testing import AsyncTestClient
from litestar.types import ASGIApp, Receive, Scope, Send

from skelett.access import (
    EVERYTHING,
    PUBLIC,
    Access,
    AccessRepo,
    Permission,
    Principal,
    requires,
)
from skelett.ports import ClockPort
from skelett.testing import Client, sign_in

from .conftest import tests
from .example.app import ItemPermission, ShelfPermission, access, app

_ITEM = {"id": "item_aaaaaaaaaa", "name": "Pallet"}
_PASSWORD = "correct horse battery"


async def _account(
    login: str = "ann@example.test",
    password: str | None = _PASSWORD,
    *,
    chosen: bool = True,
    permissions: list[str] | None = None,
    scope: str | None = None,
) -> str:
    """An account with that password: one its owner chose, or a first one."""
    async with AccessRepo.open() as repo:
        service = access.service(repo)
        account = await service.add_account(login, "Ann", password)
        if password is not None and chosen:
            await service.set_password(account, password, by_its_owner=True)
        if permissions is not None:
            role = await service.keep_role(f"role of {login}", permissions)
            await service.grant(account.id, role.id, scope)
        await repo.commit()
        return account.id


async def _sign_in(client: Client, login: str, password: str = _PASSWORD) -> int:
    answer = await client.post("/session", json={"login": login, "password": password})
    return answer.status_code


def test_signing_in_gives_a_session_and_signing_out_ends_it() -> None:
    async def test(client: Client) -> None:
        await _account(permissions=[EVERYTHING])
        assert (await client.get("/session")).status_code == 401

        # Without regard to case or the spaces around it.
        signed_in = await client.post(
            "/session", json={"login": " Ann@Example.test ", "password": _PASSWORD}
        )
        assert signed_in.status_code == 200, signed_in.text
        cookie = signed_in.headers["set-cookie"].lower()
        assert "httponly" in cookie and "samesite=lax" in cookie
        session = (await client.get("/session")).json()
        assert session["login"] == "ann@example.test"
        assert session["hasFirstPassword"] is False
        # A role's "*" is written out, by the app's catalog.
        assert session["held"] == [{"scope": None, "permissions": access.catalog}]
        assert access.catalog[:3] == ["item.read", "item.write", "shelf.read"]

        token = client.cookies.get("example_session")
        assert token
        assert (await client.delete("/session")).status_code == 204
        # The session is ended, not only the cookie taken back.
        client.cookies.set("example_session", token)
        answer = await client.get("/session")
        assert answer.status_code == 401
        assert answer.json()["code"] == "signed_out"

    tests.with_app(test)


def test_a_wrong_login_and_a_wrong_password_are_answered_alike() -> None:
    async def test(client: Client) -> None:
        await _account()
        await _account("none@example.test", password=None)
        answers = [
            await client.post("/session", json={"login": login, "password": password})
            for login, password in [
                ("ann@example.test", "not the password"),
                ("nobody@example.test", _PASSWORD),
                # An account without a password signs in with none.
                ("none@example.test", _PASSWORD),
            ]
        ]
        assert [answer.status_code for answer in answers] == [401, 401, 401]
        assert len({answer.text for answer in answers}) == 1
        assert answers[0].json()["code"] == "wrong_credentials"
        assert "set-cookie" not in answers[0].headers

    tests.with_app(test)


def test_a_session_runs_out() -> None:
    async def test(client: Client) -> None:
        await _account()
        assert await _sign_in(client, "ann@example.test") == 200
        tests.later(12 * 3600 - 60)
        assert (await client.get("/session")).status_code == 200
        tests.later(61)
        assert (await client.get("/session")).status_code == 401

    tests.with_app(test)


def test_wrong_passwords_slow_down_their_account_and_nobody_else() -> None:
    async def test(client: Client) -> None:
        await _account()
        await _account("ben@example.test")
        for _ in range(5):
            assert await _sign_in(client, "ann@example.test", "wrong") == 401
        # The right password waits too: whoever guesses is not told when they hit.
        refused = await client.post(
            "/session", json={"login": "ann@example.test", "password": _PASSWORD}
        )
        assert refused.status_code == 429
        assert refused.json()["code"] == "too_many_attempts"
        assert 0 < int(refused.headers["retry-after"]) <= 15 * 60
        assert await _sign_in(client, "ben@example.test") == 200

        tests.later(15 * 60 + 1)
        assert await _sign_in(client, "ann@example.test") == 200

    tests.with_app(test)


def _reached_from(address: str) -> ASGIApp:
    """The app, as a caller at that address on the internet reaches it."""

    async def reached(scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http":
            scope["client"] = (address, 50000)
        await app(scope, receive, send)

    return reached


def test_wrong_passwords_from_an_address_slow_down_nobody_at_another() -> None:
    async def test(client: Client) -> None:
        await _account()
        # Where the app listens for both, an IPv4 address comes written as an IPv6 one.
        async with (
            AsyncTestClient(app=_reached_from("::ffff:203.0.113.7")) as guesser,
            AsyncTestClient(app=_reached_from("203.0.113.7")) as guesser_too,
            AsyncTestClient(app=_reached_from("::ffff:198.51.100.20")) as ann,
        ):
            for number in range(20):
                login = f"nobody{number}@example.test"
                assert await _sign_in(guesser, login, "wrong") == 401
            assert await _sign_in(guesser, "ann@example.test") == 429
            # The same address, written as it is.
            assert await _sign_in(guesser_too, "ann@example.test") == 429
            assert await _sign_in(ann, "ann@example.test") == 200

    tests.with_app(test)


def test_a_first_password_is_changed_before_anything_else() -> None:
    async def test(client: Client) -> None:
        await _account(chosen=False, permissions=[EVERYTHING])
        assert await _sign_in(client, "ann@example.test") == 200
        assert (await client.get("/session")).json()["hasFirstPassword"] is True
        refused = await client.get("/items/item_aaaaaaaaaa")
        assert refused.status_code == 403
        assert refused.json()["code"] == "first_password"

        wrong = await client.put(
            "/session/password", json={"current": "wrong", "new": "a new long password"}
        )
        assert wrong.status_code == 400
        assert wrong.json()["extra"][0]["path"] == ["current"]
        short = await client.put(
            "/session/password", json={"current": _PASSWORD, "new": "short"}
        )
        assert short.status_code == 400
        assert short.json()["extra"][0]["code"] == "at_least_characters"
        # The one somebody else set is not chosen again.
        same = await client.put(
            "/session/password", json={"current": _PASSWORD, "new": _PASSWORD}
        )
        assert (same.status_code, same.json()["extra"][0]["path"]) == (400, ["new"])
        assert (await client.get("/session")).json()["hasFirstPassword"] is True

        changed = await client.put(
            "/session/password",
            json={"current": _PASSWORD, "new": "a new long password"},
        )
        assert changed.status_code == 204, changed.text
        assert (await client.get("/session")).json()["hasFirstPassword"] is False
        assert (await client.get("/items/item_aaaaaaaaaa")).status_code == 404
        client.cookies.clear()
        assert await _sign_in(client, "ann@example.test") == 401
        assert await _sign_in(client, "ann@example.test", "a new long password") == 200

    tests.with_app(test)


def test_changing_the_password_signs_out_whoever_else_is_signed_in_as_them() -> None:
    async def test(client: Client) -> None:
        await _account()
        assert await _sign_in(client, "ann@example.test") == 200
        elsewhere = client.cookies.get("example_session")
        assert await _sign_in(client, "ann@example.test") == 200
        here = client.cookies.get("example_session")
        assert elsewhere and here and elsewhere != here

        changed = await client.put(
            "/session/password",
            json={"current": _PASSWORD, "new": "a new long password"},
        )
        assert changed.status_code == 204
        assert (await client.get("/session")).status_code == 200
        client.cookies.set("example_session", elsewhere)
        assert (await client.get("/session")).status_code == 401

    tests.with_app(test)


def test_a_locked_account_is_signed_out_and_signs_in_no_more() -> None:
    async def test(client: Client) -> None:
        account_id = await _account()
        assert await _sign_in(client, "ann@example.test") == 200
        async with AccessRepo.open() as repo:
            account = await repo.account(account_id)
            assert account is not None
            await access.service(repo).lock(account)
            await repo.commit()
        assert (await client.get("/session")).status_code == 401
        assert await _sign_in(client, "ann@example.test") == 401

    tests.with_app(test)


def test_a_route_is_for_whoever_holds_its_permission() -> None:
    async def test(client: Client) -> None:
        # Anybody.
        assert (await client.get("/health")).status_code == 200
        # Nobody signed in.
        refused = await client.get("/items/item_aaaaaaaaaa")
        assert refused.status_code == 401

        await sign_in(client, access, ItemPermission.READ)
        assert (await client.get("/whoami")).json()["name"] == "Tester"
        assert (await client.get("/items/item_aaaaaaaaaa")).status_code == 404
        refused = await client.put("/items/item_aaaaaaaaaa", json=_ITEM)
        assert refused.status_code == 403
        assert refused.json()["code"] == "not_allowed"

        await sign_in(client, access, ItemPermission.WRITE, login="writer@example.test")
        assert (
            await client.put("/items/item_aaaaaaaaaa", json=_ITEM)
        ).status_code == 200
        # Writing is not reading: each is said.
        assert (await client.get("/items/item_aaaaaaaaaa")).status_code == 403

    tests.with_app(test)


def test_a_permission_is_held_in_a_scope_or_everywhere() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.READ, scope="a")
        assert (await client.get("/items/item_x?shelf=a")).status_code == 404
        assert (await client.get("/items/item_x?shelf=b")).status_code == 403
        # A request that names no scope is for whoever holds it everywhere.
        assert (await client.get("/items/item_x")).status_code == 403

        await sign_in(client, access, ItemPermission.READ, login="all@example.test")
        for query in ["?shelf=a", "?shelf=b", ""]:
            assert (await client.get(f"/items/item_x{query}")).status_code == 404

    tests.with_app(test)


def test_a_route_for_whoever_holds_it_anywhere_shows_what_they_may_see() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.READ)
        assert (await client.get("/shelves")).status_code == 403

        await sign_in(client, access, ShelfPermission.READ, scope="a", login="a@x.test")
        await sign_in(client, access, ShelfPermission.READ, scope="c", login="a@x.test")
        assert (await client.get("/shelves")).json() == ["a", "c"]

        await sign_in(client, access, ShelfPermission.READ, login="all@x.test")
        assert (await client.get("/shelves")).json() == ["a", "b", "c"]

    tests.with_app(test)


async def _key(
    permissions: list[str],
    scope: str | None = None,
    expires_at: datetime.datetime | None = None,
) -> tuple[str, str]:
    async with AccessRepo.open() as repo:
        stored, key = await access.service(repo).issue_key(
            "exm_", "The warehouse's system", permissions, scope, expires_at=expires_at
        )
        await repo.commit()
        return stored.id, key


def test_a_key_reaches_what_it_was_issued_for_and_nothing_else() -> None:
    async def test(client: Client) -> None:
        key_id, key = await _key(["item.read"], scope="a")
        assert key.startswith("exm_") and len(key) == len("exm_") + 48
        bearer = {"Authorization": f"Bearer {key}"}

        assert (await client.get("/whoami", headers=bearer)).json() == {
            "name": "The warehouse's system",
            "key": key_id,
        }
        assert (
            await client.get("/items/item_x?shelf=a", headers=bearer)
        ).status_code == 404
        assert (
            await client.get("/items/item_x?shelf=b", headers=bearer)
        ).status_code == 403
        assert (
            await client.put("/items/item_x?shelf=a", json=_ITEM, headers=bearer)
        ).status_code == 403
        # A key has no session.
        assert (await client.get("/session", headers=bearer)).status_code == 403

        # A key that is nearly it is nobody's.
        nearly = {"Authorization": f"Bearer {key[:-1]}{'a' if key[-1] != 'a' else 'b'}"}
        assert (await client.get("/whoami", headers=nearly)).status_code == 401
        assert (
            await client.get("/whoami", headers={"Authorization": "Bearer exm_"})
        ).status_code == 401

        async with AccessRepo.open() as repo:
            stored = await repo.key_by_prefix(key[:-40])
            assert stored is not None and stored.last_used_at is not None
            stored.revoked_at = ClockPort.now()
            await repo.commit()
        assert (await client.get("/whoami", headers=bearer)).status_code == 401

    tests.with_app(test)


def test_a_key_with_an_end_is_refused_from_then_on() -> None:
    async def test(client: Client) -> None:
        _, key = await _key(
            ["*"], expires_at=ClockPort.now() + datetime.timedelta(hours=1)
        )
        bearer = {"Authorization": f"Bearer {key}"}
        assert (await client.get("/whoami", headers=bearer)).status_code == 200
        tests.later(3601)
        assert (await client.get("/whoami", headers=bearer)).status_code == 401

    tests.with_app(test)


def test_an_app_with_a_route_that_names_no_policy_does_not_start() -> None:
    @get("/open", opt=PUBLIC)
    async def said() -> None: ...

    @get("/forgotten")
    async def forgotten() -> None: ...

    with pytest.raises(ImproperlyConfiguredException) as refusal:
        access.check_routes(Litestar([said, forgotten]))
    assert "forgotten (/forgotten)" in str(refusal.value)
    assert "said" not in str(refusal.value)
    # With every route said, the API's own description is anybody's, and it starts.
    access.check_routes(Litestar([said]))


def test_a_route_beside_the_api_s_description_says_who_it_is_for_too() -> None:
    @get("/open", opt=PUBLIC)
    async def said() -> None: ...

    @get("/schemas")
    async def beside() -> None: ...

    @get("/schema/of-a-customer")
    async def below() -> None: ...

    with pytest.raises(ImproperlyConfiguredException) as refusal:
        access.check_routes(Litestar([said, beside, below]))
    assert "beside (/schemas)" in str(refusal.value)
    assert "below (/schema/of-a-customer)" in str(refusal.value)
    assert "/schema/openapi.json" not in str(refusal.value)


def test_a_route_s_policy_is_described_only_where_the_app_asks_for_it() -> None:
    @get("/kept", opt=requires(ItemPermission.READ), security=[{"customerKey": []}])
    async def kept() -> None:
        """Written for the customers' developers."""

    def described(app: Litestar) -> dict[str, Any]:
        return app.openapi_schema.to_schema()["paths"]["/kept"]["get"]

    # Checked alone, the route's description stays what the app wrote for its readers.
    checked = Litestar([kept], openapi_config=OpenAPIConfig("Kept", "1"))
    access.check_routes(checked)
    assert "description" not in described(checked)
    assert described(checked)["security"] == [{"customerKey": []}]

    @get("/kept", opt=requires(ItemPermission.READ))
    async def told() -> None: ...

    told_of = Litestar([told], openapi_config=OpenAPIConfig("Told", "1"))
    access.describe_routes(told_of)
    assert described(told_of)["description"] == "Requires the permission `item.read`."
    assert described(told_of)["security"] == [{"session": []}, {"key": []}]


def test_the_api_s_description_says_who_each_route_is_for() -> None:
    async def test(client: Client) -> None:
        # Anybody's, as the description of an API is.
        described = (await client.get("/schema/openapi.json")).json()
        paths = described["paths"]
        save = paths["/items/{item_id}"]["put"]
        assert save["description"] == "Requires the permission `item.write`."
        assert save["security"] == [{"session": []}, {"key": []}]
        # What the route says of itself comes first.
        printed = paths["/items/{item_id}/print"]["post"]["description"]
        assert printed.startswith("Changes no row")
        assert printed.endswith("Requires the permission `item.read`.")
        shelves = paths["/shelves"]["get"]["description"]
        assert shelves.endswith("`shelf.read`, held in any scope.")
        assert "security" not in paths["/health"]["get"]
        assert paths["/whoami"]["get"]["description"].startswith("For whoever")
        schemes = described["components"]["securitySchemes"]
        assert schemes["session"]["name"] == "example_session"

    tests.with_app(test)


def test_a_permission_is_named_once() -> None:
    class Again(Permission):
        READ = "item.read"

    with pytest.raises(ValueError, match="item.read"):
        Access([ItemPermission, Again], cookie="c")


def test_what_a_principal_may_do() -> None:
    person = Principal(
        name="Ann",
        permissions={
            None: frozenset({"item.read"}),
            "a": frozenset({"item.write"}),
            "b": frozenset({EVERYTHING}),
        },
    )
    assert person.may("item.read") and person.may("item.read", "z")
    assert person.may("item.write", "a")
    assert not person.may("item.write") and not person.may("item.write", "z")
    assert person.may("shelf.read", "b") and not person.may("shelf.read", "a")
    assert person.scopes("item.read") is None
    assert person.scopes("item.write") == {"a", "b"}
    assert person.scopes("shelf.read") == {"b"}
    assert Principal(name="Nobody").scopes("item.read") == set()
