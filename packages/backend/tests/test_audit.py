"""The trail of who changed what."""

import datetime

import pytest
from litestar.testing import AsyncTestClient
from sqlalchemy import delete, select, text, update
from sqlalchemy.exc import DBAPIError

from skelett.access import AccessRepo, Principal, acting_as
from skelett.accounts import AccountPermission
from skelett.audit import AuditEntryModel, AuditRepo, check_protected, protection
from skelett.database import BaseRepo
from skelett.ports import ClockPort
from skelett.testing import Client, sign_in

from .conftest import tests
from .example.app import ItemPermission, access, app, mailed
from .example.models import ItemModel

_ID = "item_aaaaaaaaaa"
_ITEM = {"id": _ID, "name": "Pallet", "price": "12.50"}


async def _trail(kind: str | None = None) -> list[AuditEntryModel]:
    async with AuditRepo.open() as trail:
        found = select(AuditEntryModel).order_by(AuditEntryModel.position)
        if kind is not None:
            found = found.where(AuditEntryModel.record_kind == kind)
        return list(await trail.session.scalars(found))


def test_a_record_s_history_says_who_changed_what_from_what_to_what() -> None:
    async def test(client: Client) -> None:
        ann = await sign_in(client, access, ItemPermission.READ, ItemPermission.WRITE)
        saved = (await client.put(f"/items/{_ID}", json=_ITEM)).json()
        tests.later(60)
        await client.put(
            f"/items/{_ID}", json={**saved, "price": "14.00", "note": "Fragile"}
        )
        tests.later(60)
        assert (await client.post(f"/items/{_ID}/print")).status_code == 204

        history = (await client.get(f"/items/{_ID}/history")).json()
        # The newest first.
        assert [entry["event"] for entry in history] == [
            "item.printed",
            "item.updated",
            "item.created",
        ]
        printed, updated, created = history
        assert created["changes"] == {
            "name": {"new": "Pallet"},
            "price": {"new": "12.50"},
        }
        # Only what changed, each from what to what; not that it was saved again.
        assert updated["changes"] == {
            "price": {"old": "12.50", "new": "14.00"},
            "note": {"old": None, "new": "Fragile"},
        }
        assert printed["changes"] is None and printed["details"] == {"copies": 2}
        for entry in history:
            assert entry["actorKind"] == "person"
            assert entry["actorLabel"] == ann.name
            assert entry["recordId"] == _ID
        assert updated["recordLabel"] == "Pallet"

    tests.with_app(test)


def test_a_save_that_changes_nothing_leaves_no_entry_and_a_refused_one_none() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.READ, ItemPermission.WRITE)
        saved = (await client.put(f"/items/{_ID}", json=_ITEM)).json()
        assert (await client.put(f"/items/{_ID}", json=saved)).status_code == 200
        # A stale save, and one that conflicts with another record's name.
        stale = await client.put(f"/items/{_ID}", json={**saved, "revision": 7})
        assert stale.status_code == 409
        taken = await client.put(
            "/items/item_bbbbbbbbbb", json={**_ITEM, "id": "item_bbbbbbbbbb"}
        )
        assert taken.status_code == 409
        assert [entry.event for entry in await _trail("item")] == ["item.created"]

    tests.with_app(test)


def test_what_is_rolled_back_leaves_no_entry() -> None:
    async def test(_: Client) -> None:
        async with BaseRepo.open() as repo:
            repo.add(ItemModel(id=_ID, name="Pallet"))
            await repo.flush()
            await repo.session.rollback()
        assert await _trail() == []

    tests.with_app(test)


def test_a_deleted_record_s_entry_keeps_what_it_was() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.WRITE)
        await client.put(f"/items/{_ID}", json=_ITEM)
        client.cookies.clear()
        # Outside a request: by the system, or by whoever it is said to act as.
        async with BaseRepo.open() as repo:
            with acting_as(Principal(name="Nightly clean-up")):
                await repo.delete(await repo.session.get_one(ItemModel, _ID))
                await repo.commit()
            repo.add(ItemModel(id="item_cccccccccc", name="Crate"))
            await repo.commit()
        created, deleted, by_system = await _trail("item")
        assert deleted.event == "item.deleted"
        assert deleted.changes == {"name": {"old": "Pallet"}, "price": {"old": "12.50"}}
        assert deleted.record_label == "Pallet"
        assert (deleted.actor_kind, deleted.actor_label) == (
            "person",
            "Nightly clean-up",
        )
        assert created.actor_kind == "person"
        assert (by_system.actor_kind, by_system.actor_label) == ("system", None)

    tests.with_app(test)


def test_who_was_given_what_is_on_the_trail_without_any_secret() -> None:
    async def test(client: Client) -> None:
        async with AccessRepo.open() as repo:
            service = access.service(repo)
            account = await service.add_account("ann@example.test", "Ann", "first one")
            role = await service.keep_role("Dispatcher", ["item.read"])
            await service.grant(account.id, role.id, "a")
            await service.set_password(account, "a long password", by_its_owner=True)
            await service.keep_role("Dispatcher", ["item.read", "item.write"])
            await service.take_away(account.id, role.id, "a")
            issued, key = await service.issue_key("exm_", "Warehouse", ["item.read"])
            issued.revoked_at = ClockPort.now()
            await repo.commit()
        signed_in = await client.post(
            "/session",
            json={"login": "ann@example.test", "password": "a long password"},
        )
        assert signed_in.status_code == 200
        assert (await client.delete("/session")).status_code == 204

        trail = await _trail()
        assert [entry.event for entry in trail] == [
            "account.created",
            "role.created",
            "grant.granted",
            "account.updated",
            "role.updated",
            "grant.taken_away",
            "api_key.issued",
            "api_key.revoked",
            "session.signed_in",
            "session.signed_out",
        ]
        by_event = {entry.event: entry for entry in trail}
        # A password is recorded as changed, and no more.
        changed = by_event["account.updated"].changes
        assert changed is not None and changed["password_hash"] == {"redacted": True}
        assert by_event["role.updated"].changes == {
            "permissions": {"old": ["item.read"], "new": ["item.read", "item.write"]}
        }
        # A grant is on its account's page, in its scope.
        granted = by_event["grant.granted"]
        assert (granted.root_kind, granted.root_id) == ("account", account.id)
        assert granted.scope == "a"
        assert by_event["session.signed_in"].changes == {
            "account_id": {"new": account.id},
            "method": {"new": "password"},
        }
        # Whoever signs in is known by the session they begin, and still known as
        # they sign out.
        for event in ["session.signed_in", "session.signed_out"]:
            entry = by_event[event]
            assert (entry.actor_kind, entry.actor_id, entry.actor_label) == (
                "person",
                account.id,
                "Ann",
            )
        # A key that is revoked is so on the trail, and no more than that.
        revoked = by_event["api_key.revoked"]
        assert revoked.changes is not None
        assert set(revoked.changes) == {"revoked_at"}
        assert revoked.changes["revoked_at"]["old"] is None
        everything = " ".join(str(entry.changes) for entry in trail)
        assert key not in everything and "argon2" not in everything
        assert "secret_hash" in str(by_event["api_key.issued"].changes)
        assert "token_hash" not in everything

    tests.with_app(test)


def test_the_database_refuses_to_change_or_delete_an_entry() -> None:
    async def test(client: Client) -> None:
        await sign_in(client, access, ItemPermission.WRITE)
        await client.put(f"/items/{_ID}", json=_ITEM)
        for change in [
            update(AuditEntryModel).values(actor_label="Nobody"),
            delete(AuditEntryModel),
            text("UPDATE audit_trail SET changes = NULL"),
            text("TRUNCATE audit_trail"),
        ]:
            async with BaseRepo.open() as repo:
                with pytest.raises(DBAPIError, match="written once"):
                    await repo.session.execute(change)
        entries = await _trail("item")
        assert len(entries) == 1 and entries[0].actor_label == "Tester"
        async with AuditRepo.open() as trail:
            assert await trail.is_protected()

    tests.with_app(test)


def test_whoever_is_signed_out_by_a_new_password_or_a_lock_is_on_the_trail() -> None:
    async def test(client: Client) -> None:
        password = "a long password"
        async with AccessRepo.open() as repo:
            service = access.service(repo)
            account = await service.add_account("ann@example.test", "Ann", password)
            await service.set_password(account, password, by_its_owner=True)
            await repo.commit()
        hers = {"login": "ann@example.test", "password": password}
        async with AsyncTestClient(app=app) as elsewhere:
            assert (await elsewhere.post("/session", json=hers)).status_code == 200
            assert (await client.post("/session", json=hers)).status_code == 200
            changed = await client.put(
                "/session/password",
                json={"current": password, "new": "another long password"},
            )
            assert changed.status_code == 204
            assert (await elsewhere.get("/session")).status_code == 401

            async def sessions() -> list[tuple[str, str | None, str | None]]:
                return [
                    (entry.event, entry.root_id, entry.actor_label)
                    for entry in await _trail("session")
                ]

            # Where she was signed in elsewhere, she was signed out, by herself.
            assert await sessions() == [
                ("session.signed_in", account.id, "Ann"),
                ("session.signed_in", account.id, "Ann"),
                ("session.signed_out", account.id, "Ann"),
            ]

            boss = await sign_in(
                elsewhere, access, *AccountPermission, login="boss@example.test"
            )
            locked = await elsewhere.put(
                f"/accounts/{account.id}",
                json={"name": "Ann", "isLocked": True, "roleIds": []},
            )
            assert locked.status_code == 200, locked.text
            assert (await client.get("/session")).status_code == 401
            assert (await sessions())[3:] == [
                ("session.signed_in", boss.account_id, "Boss"),
                ("session.signed_out", account.id, "Boss"),
            ]

    tests.with_app(test)


def test_a_link_is_on_the_trail_with_whoever_asked_for_it() -> None:
    async def test(client: Client) -> None:
        mailed.clear()
        async with AccessRepo.open() as repo:
            role = await access.service(repo).keep_role("Admin", ["*"])
            await repo.commit()
        ann = await sign_in(AsyncTestClient(app=app), access, login="ann@example.test")
        await sign_in(client, access, *AccountPermission, login="boss@example.test")
        invited = await client.post(
            "/accounts", json={"login": "new@example.test", "roleIds": [role.id]}
        )
        assert invited.status_code == 201, invited.text
        assert (
            await client.post(f"/accounts/{ann.account_id}/link")
        ).status_code == 200
        to_new, to_ann = mailed

        made = await _trail("account_link")
        assert [(entry.event, entry.record_label) for entry in made] == [
            ("account_link.created", "new@example.test"),
            ("account_link.created", "ann@example.test"),
        ]
        assert {(entry.actor_kind, entry.actor_label) for entry in made} == {
            ("person", "Boss")
        }
        invitation, to_password = made
        # What following it will give, and to whom, is said as it is asked for.
        assert invitation.changes is not None
        assert invitation.changes["purpose"] == {"new": "invitation"}
        assert invitation.changes["role_ids"] == {"new": [role.id]}
        assert (to_password.root_kind, to_password.root_id) == (
            "account",
            ann.account_id,
        )
        everything = " ".join(str(entry.changes) for entry in made)
        assert to_new.token not in everything and to_ann.token not in everything
        assert "token_hash" not in everything

        # Whoever follows it is not signed in: that it was followed says the rest.
        client.cookies.clear()
        followed = await client.post(
            f"/account-links/{to_ann.token}", json={"password": "a long password"}
        )
        assert followed.status_code == 200
        used = (await _trail("account_link"))[-1]
        assert (used.event, used.record_id) == (
            "account_link.updated",
            to_password.record_id,
        )
        assert used.changes is not None and set(used.changes) == {"used_at"}

    tests.with_app(test)


def test_an_app_does_not_start_on_a_trail_whose_protection_was_changed() -> None:
    async def test(client: Client) -> None:
        await check_protected()
        lets_through = """
            CREATE OR REPLACE FUNCTION audit_trail_is_append_only() RETURNS trigger
            AS $$ BEGIN RETURN coalesce(NEW, OLD); END; $$ LANGUAGE plpgsql
        """
        switched_off = "ALTER TABLE audit_trail DISABLE TRIGGER USER"
        try:
            for change in [lets_through, switched_off]:
                async with BaseRepo.open() as repo:
                    await repo.session.execute(text(change))
                    await repo.commit()
                with pytest.raises(RuntimeError, match="not protected"):
                    await check_protected()
                await _protect(kept_years=None)
                async with BaseRepo.open() as repo:
                    await repo.session.execute(
                        text("ALTER TABLE audit_trail ENABLE TRIGGER USER")
                    )
                    await repo.commit()
                await check_protected()
        finally:
            await _protect(kept_years=None)
            async with BaseRepo.open() as repo:
                await repo.session.execute(
                    text("ALTER TABLE audit_trail ENABLE TRIGGER USER")
                )
                await repo.commit()

    tests.with_app(test)


async def _protect(kept_years: int | None) -> None:
    """As a revision of the app's does."""
    async with BaseRepo.open() as repo:
        for statement in protection(kept_years):
            await repo.session.execute(text(statement))
        await repo.commit()


def test_an_entry_older_than_the_years_an_app_keeps_it_may_go_and_no_other() -> None:
    async def test(client: Client) -> None:
        now = ClockPort.now()

        def days_ago(days: int) -> datetime.datetime:
            return now - datetime.timedelta(days=days)

        # Ten years are 3652 days, or 3653.
        async with BaseRepo.open() as repo:
            for event, days in [("old", 4400), ("older", 4800), ("nearly", 3640)]:
                repo.add(
                    AuditEntryModel(
                        event=f"item.{event}",
                        record_kind="item",
                        root_kind="item",
                        actor_kind="system",
                        occurred_at=days_ago(days),
                    )
                )
                await repo.flush()
            await repo.commit()
        await sign_in(client, access, ItemPermission.WRITE)
        await client.put(f"/items/{_ID}", json=_ITEM)

        await _protect(kept_years=10)
        try:
            # With a period the trail is protected as well as without, and the app starts.
            await check_protected()
            # One that is not ten years old among them: none goes.
            async with AuditRepo.open() as trail:
                with pytest.raises(DBAPIError, match="kept 10 years"):
                    await trail.delete_before(days_ago(3600), 10)
            assert len(await _trail("item")) == 4
            # Old as they are, the entries are not emptied at once,
            async with BaseRepo.open() as repo:
                with pytest.raises(DBAPIError, match="kept 10 years"):
                    await repo.session.execute(text("TRUNCATE audit_trail"))
            # and none is changed.
            async with BaseRepo.open() as repo:
                with pytest.raises(DBAPIError, match="written once"):
                    await repo.session.execute(
                        update(AuditEntryModel)
                        .where(AuditEntryModel.event == "item.older")
                        .values(actor_label="Nobody")
                    )
            # The oldest first, and no more than asked for.
            async with AuditRepo.open() as trail:
                assert await trail.delete_before(days_ago(3660), 1) == 1
                await trail.commit()
            assert [entry.event for entry in await _trail("item")] == [
                "item.old",
                "item.nearly",
                "item.created",
            ]
            async with AuditRepo.open() as trail:
                assert await trail.delete_before(days_ago(3660), 10) == 1
                assert await trail.delete_before(days_ago(3660), 10) == 0
                await trail.commit()
            assert [entry.event for entry in await _trail("item")] == [
                "item.nearly",
                "item.created",
            ]
        finally:
            await _protect(kept_years=None)
        # Without a period again, also what is old stays.
        async with BaseRepo.open() as repo:
            with pytest.raises(DBAPIError, match="written once"):
                await repo.session.execute(delete(AuditEntryModel))

    tests.with_app(test)
