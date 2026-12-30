import datetime
import logging
from dataclasses import dataclass

from skelett.access.access_repo import AccessRepo
from skelett.access.account_model import AccountModel
from skelett.access.api_key_model import ApiKeyModel
from skelett.access.attempts import (
    WRONG_PASSWORD_FOR_ACCOUNT,
    WRONG_PASSWORD_FROM_ADDRESS,
    Attempts,
)
from skelett.access.permission import EVERYTHING
from skelett.access.principal import Principal, acting_as
from skelett.access.role_model import GrantModel, RoleModel
from skelett.access.secrets import digest, password_hash, password_matches, same
from skelett.access.session_model import SessionModel
from skelett.ports import ClockPort, RandomPort

log = logging.getLogger(__name__)

_SESSION_TOKEN_LENGTH = 48
# A key reads its mark and eight characters, which find it, then forty more, which
# prove it.
_KEY_ID_LENGTH = 8
_KEY_SECRET_LENGTH = 40
# How often a key's use is noted at most.
_USE_NOTED_EVERY = datetime.timedelta(minutes=1)


@dataclass(frozen=True)
class SignedIn:
    """A new session with its token, which goes into the browser's cookie and is kept
    nowhere else."""

    principal: Principal
    token: str


class AccessService:
    """Who may call, and as whom: accounts, their passwords and sessions, the roles
    they hold, and the API's keys. Of a password, a session's token and a key only a
    hash is kept. An app's own operations call it too: to make an account for a person
    it knows, to grant a role, to issue a key."""

    class LockedError(RuntimeError):
        """Too many wrong passwords for the account, or from the address: signing in
        to it, or from there, waits."""

        def __init__(self, retry_after: datetime.timedelta) -> None:
            super().__init__("Too many wrong passwords")
            self.retry_after = retry_after

    class TakenError(ValueError):
        """Another account signs in with this already."""

    def __init__(self, repo: AccessRepo, session_lifetime: datetime.timedelta) -> None:
        self.repo = repo
        self.session_lifetime = session_lifetime

    @staticmethod
    def login_of(written: str) -> str:
        """What an account signs in with, as it is stored: trimmed and without regard
        to case, so Ann@x.com and ann@x.com are one account. In lower case and no
        further: what is mailed to it has to reach the address as it was written."""
        return written.strip().lower()

    # Accounts

    async def add_account(
        self, login: str, name: str, password: str | None = None
    ) -> AccountModel:
        """A new account. A password given here is a first one, which somebody else
        chose: its owner changes it before anything else. Without one the account
        cannot sign in until it is given one, or signs in another way."""
        stored = self.login_of(login)
        if await self.repo.account_by_login(stored) is not None:
            raise self.TakenError(stored)
        account = AccountModel(
            login=stored,
            name=name.strip(),
            password_hash=None if password is None else await password_hash(password),
        )
        self.repo.add(account)
        await self.repo.flush()
        return account

    async def set_password(
        self, account: AccountModel, password: str, *, by_its_owner: bool
    ) -> None:
        """Gives the account another password. One its owner chose is theirs to keep;
        one somebody else set is a first password again."""
        account.password_hash = await password_hash(password)
        account.password_changed_at = ClockPort.now() if by_its_owner else None

    async def lock(self, account: AccountModel) -> None:
        """The account signs in no more, and whoever is signed in as it is signed out."""
        account.locked_at = ClockPort.now()
        await self.repo.end_sessions(account.id)

    # Signing in

    async def sign_in(
        self, login: str, password: str, address: str | None
    ) -> SignedIn | None:
        """A new session for the account that signs in with this; None for a wrong
        login or password, a locked account, or one without a password, each answered
        alike and in alike time. Wrong passwords slow down the account they are for,
        whether it is anyone's or not, and the address on the internet they come
        from, and nobody else."""
        account_key = self.login_of(login)
        address_key = Attempts.address(address)
        # Counted as wrong before the password is checked, so that of attempts made
        # at once none passes the limit unseen; a right password gives them back.
        try:
            Attempts.take(WRONG_PASSWORD_FOR_ACCOUNT, account_key)
            try:
                Attempts.take(WRONG_PASSWORD_FROM_ADDRESS, address_key)
            except Attempts.TooManyError:
                Attempts.give_back(WRONG_PASSWORD_FOR_ACCOUNT, account_key)
                raise
        except Attempts.TooManyError as error:
            log.warning("A sign-in was refused: too many wrong passwords")
            raise self.LockedError(error.retry_after) from error
        account = await self.repo.account_by_login(account_key)
        right = await password_matches(
            account.password_hash if account else None, password
        )
        if account is None or not right or account.locked_at is not None:
            log.warning("A sign-in was refused: wrong login or password")
            return None
        Attempts.forget(WRONG_PASSWORD_FOR_ACCOUNT, account_key)
        Attempts.give_back(WRONG_PASSWORD_FROM_ADDRESS, address_key)
        return await self.start_session(account, "password")

    async def password_is_right(self, account: AccountModel, password: str) -> bool:
        """Whether the password is the account's, as a signed-in person confirms who
        they are: a wrong one slows down their account as one at signing in does."""
        try:
            Attempts.take(WRONG_PASSWORD_FOR_ACCOUNT, account.login)
        except Attempts.TooManyError as error:
            raise self.LockedError(error.retry_after) from error
        right = await password_matches(account.password_hash, password)
        if right:
            Attempts.forget(WRONG_PASSWORD_FOR_ACCOUNT, account.login)
        return right

    async def start_session(self, account: AccountModel, method: str) -> SignedIn:
        """Signs the account in, by the method that proved who it is: "password" here,
        or what an app's own route for another method names, such as "kerberos" for
        Windows sign-on or "link" for a mailed one. That route proves who is calling
        its own way, finds their account, and starts the session here. The session is
        begun by the person who signs in, and the audit trail says so: nobody was
        signed in yet to name."""
        now = ClockPort.now()
        token = RandomPort.token(_SESSION_TOKEN_LENGTH)
        await self.repo.end_sessions(account.id, expired_by=now)
        session = SessionModel(
            token_hash=digest(token),
            account_id=account.id,
            method=method,
            expires_at=now + self.session_lifetime,
        )
        self.repo.add(session)
        account.last_sign_in_at = now
        with acting_as(Principal(name=account.name, account_id=account.id)):
            await self.repo.flush()
        log.info("An account signed in, by %s", method)
        return SignedIn(await self._person(session, account), token)

    async def principal_of_session(self, token: str) -> Principal | None:
        """Whose session the token is of, with what they hold; None for one that is
        unknown or has run out, or whose account is locked."""
        found = await self.repo.session_by_token_hash(digest(token))
        if (
            found is None
            or found.expires_at <= ClockPort.now()
            or found.account.locked_at is not None
        ):
            return None
        return await self._person(found, found.account)

    async def _person(self, session: SessionModel, account: AccountModel) -> Principal:
        held: dict[str | None, set[str]] = {}
        for grant in await self.repo.grants(account.id):
            held.setdefault(grant.scope, set()).update(grant.role.permissions)
        return Principal(
            name=account.name,
            permissions={scope: frozenset(names) for scope, names in held.items()},
            account_id=account.id,
            session_id=session.id,
            login=account.login,
            has_first_password=account.password_hash is not None
            and account.password_changed_at is None,
            expires_at=session.expires_at,
        )

    # Roles

    async def keep_role(
        self, name: str, permissions: list[str], description: str | None = None
    ) -> RoleModel:
        """The role of that name, with these permissions: made, or brought to them. How
        an app seeds the roles it starts with, as it starts."""
        role = await self.repo.role_by_name(name)
        if role is None:
            role = RoleModel(name=name)
            self.repo.add(role)
        role.permissions = list(permissions)
        role.description = description
        await self.repo.flush()
        return role

    async def grant(
        self, account_id: str, role_id: str, scope: str | None = None
    ) -> GrantModel:
        """The account holds the role, in the scope or everywhere. Holding it already
        changes nothing."""
        held = await self.repo.grant(account_id, role_id, scope)
        if held is None:
            held = GrantModel(account_id=account_id, role_id=role_id, scope=scope)
            self.repo.add(held)
            await self.repo.flush()
        return held

    async def take_away(
        self, account_id: str, role_id: str, scope: str | None = None
    ) -> None:
        held = await self.repo.grant(account_id, role_id, scope)
        if held is not None:
            await self.repo.delete(held)
            await self.repo.flush()

    # Keys

    async def issue_key(
        self,
        mark: str,
        name: str,
        permissions: list[str],
        scope: str | None = None,
        *,
        issued_by: str | None = None,
        expires_at: datetime.datetime | None = None,
    ) -> tuple[ApiKeyModel, str]:
        """A new key, and the key itself, which only this gives. It starts with the
        mark, such as "tms_" or "nmn_live_", so a key says what it is a key to wherever
        it is read."""
        prefix = mark + RandomPort.token(_KEY_ID_LENGTH)
        key = prefix + RandomPort.token(_KEY_SECRET_LENGTH)
        stored = ApiKeyModel(
            name=name,
            prefix=prefix,
            secret_hash=digest(key),
            permissions=list(permissions),
            scope=scope,
            issued_by=issued_by,
            expires_at=expires_at,
        )
        self.repo.add(stored)
        await self.repo.flush()
        return stored, key

    async def principal_of_key(self, key: str) -> Principal | None:
        """The system the key speaks for, with what the key holds; None for a key that
        is unknown, revoked or run out."""
        if len(key) <= _KEY_SECRET_LENGTH:
            return None
        found = await self.repo.key_by_prefix(key[:-_KEY_SECRET_LENGTH])
        now = ClockPort.now()
        if (
            found is None
            or not same(digest(key), found.secret_hash)
            or found.revoked_at is not None
            or (found.expires_at is not None and found.expires_at <= now)
        ):
            return None
        await self.repo.note_key_use(found.id, now, now - _USE_NOTED_EVERY)
        return Principal(
            name=found.name,
            permissions={found.scope: frozenset(found.permissions)},
            api_key_id=found.id,
        )


def written_out(held: frozenset[str], catalog: list[str]) -> list[str]:
    """The permissions by name, in the catalog's order, with "*" as all of them."""
    return [name for name in catalog if EVERYTHING in held or name in held]
