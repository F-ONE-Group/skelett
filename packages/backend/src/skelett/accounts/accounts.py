import datetime
import logging
from collections.abc import Awaitable, Callable, Sequence
from dataclasses import dataclass
from typing import Any

from litestar import Controller, Request, Response, delete, get, post, put
from litestar.background_tasks import BackgroundTask
from litestar.exceptions import ImproperlyConfiguredException, NotFoundException
from litestar.status_codes import HTTP_204_NO_CONTENT, HTTP_429_TOO_MANY_REQUESTS
from sqlalchemy import select

from skelett.access import (
    EVERYTHING,
    PUBLIC,
    SIGNED_IN,
    Access,
    AccessRepo,
    AccessService,
    AccountModel,
    Attempts,
    GrantModel,
    Permission,
    RoleModel,
    SessionDocument,
    SignedInRequest,
    digest,
    requires,
)
from skelett.accounts.account_link_model import AccountLinkModel
from skelett.accounts.accounts_schema import (
    AccountDocument,
    AccountRowPage,
    AccountRowSchema,
    AccountSaveRequest,
    HandedLinkDocument,
    InvitationDocument,
    InvitationRequest,
    LinkDocument,
    LinkFollowRequest,
    LinkRequest,
    LoginChangeRequest,
    RoleDocument,
    SignUpRequest,
)
from skelett.api import Refused
from skelett.ports import ClockPort, RandomPort
from skelett.rows import RowPageRepo, RowPageRequest

log = logging.getLogger(__name__)

# Asking for a link, from an address on the internet: for any account, and whether
# there is one or not.
LINK_FROM_ADDRESS = "account_link_from_address"
Attempts.limits.setdefault(LINK_FROM_ADDRESS, (5, datetime.timedelta(minutes=15)))

_TOKEN_LENGTH = 40


class AccountPermission(Permission):
    """What the routes of the people's page ask for. An app lists it among the
    permissions of its Access, and gives it to the roles that look after people."""

    # See who has an account, and which roles they hold.
    READ = "account.read"
    # Invite, lock, and give and take roles.
    MANAGE = "account.manage"


@dataclass(frozen=True)
class AccountLink:
    """What the app mails: to which address, what for, and the token its link
    carries. The app writes the mail and the link, to the page of its own that
    follows it."""

    purpose: str
    # The address to mail it to. For a new login, the new one.
    login: str
    # Whom the mail greets, where it is known.
    name: str | None
    token: str
    expires_at: datetime.datetime
    # What the app gave the link to remember.
    data: dict[str, Any] | None = None


@dataclass(frozen=True)
class LoginChanged:
    """An account signs in with another address from now on: what the app tells the
    address before, so that its owner hears of a change that was not theirs."""

    before: str
    login: str
    name: str


@dataclass(frozen=True)
class Followed:
    """What following a link did."""

    account: AccountModel
    # It chose the account's password, so its owner is signed in by it.
    chose_password: bool
    # The address the account signed in with before, where the link changed it.
    login_before: str | None = None


class Accounts:
    """How people come by an account and how accounts are looked after, for an app
    that takes it:

        accounts = Accounts(access, send=mail_account_link)

        create_app(routes=[accounts.controller, accounts.link_controller, …], …)

    A link is mailed to an address, and whoever follows it shows the address to be
    theirs. So there is an account once its address is shown: an invitation and a
    sign-up make none until their link is followed, and then make it, with the
    password its owner chooses there. A link to a new login makes the address the
    account's once it is followed, and a link to a password lets its owner choose a
    new one.

    send is the app's: it mails the link, by whatever the app mails with. An app
    that mails from operations of its own, by link and follow, gives none and lists
    neither controller. sign_up
    lets anybody ask for an account of their own; without it an account is made by
    invitation alone. followed is what the app does once a link is followed, in the
    transaction that follows it: such as making the company a sign-up names, which
    the app kept in the link's data. login_changed tells the address an account
    signed in with before.

    hand_over is for where the app has nothing to mail with: a developer's machine, or
    an installation whose mailbox is not set up yet. A link that whoever looks after
    people asked for, an invitation or one to a password, is then theirs to pass on:
    the route answers with its token, and the people's page shows the link. Whoever is
    handed a link can follow it, so they are trusted as whoever sets a first password
    is. A link asked for any other way is told to nobody: it is mailed by send where
    there is one, and where there is none the log says that it was made, and not its
    token, so it opens nothing.

    A link is a row of AccountLinkModel, and an app whose audit trail says who was
    given what watches it: who asked for which link is on the trail then, and that it
    was followed.

    Under /accounts are the routes of the page that manages people, for whoever holds
    AccountPermission everywhere, whatever the app says a request is about: an
    account is of no scope. Under /account-links is what a person does about their
    own account: asking for a link, and following one."""

    def __init__(
        self,
        access: Access,
        *,
        send: Callable[[AccountLink], Awaitable[None]] | None = None,
        link_lifetime: datetime.timedelta = datetime.timedelta(days=3),
        sign_up: bool = False,
        followed: Callable[
            [AccessRepo, AccountLinkModel, AccountModel], Awaitable[None]
        ]
        | None = None,
        login_changed: Callable[[LoginChanged], Awaitable[None]] | None = None,
        hand_over: bool = False,
    ) -> None:
        self.access = access
        self.send = send
        self.hand_over = hand_over
        self.link_lifetime = link_lifetime
        self.sign_up = sign_up
        self.followed = followed
        self.login_changed = login_changed
        self.controller = _accounts_controller(self)
        self.link_controller = _links_controller(self)

    async def mail(self, link: AccountLink) -> None:
        """Mails the link, by the app's send. An app that hands links over and has
        no send says in its log that the link was made, and never its token: whoever
        reads the log follows nobody's link."""
        if self.send is not None:
            await self.send(link)
        elif self.hand_over:
            log.warning(
                "Not mailed, as the app hands links over: a link for %s (%s)",
                link.login,
                link.purpose,
            )
        else:
            raise ImproperlyConfiguredException(
                "Accounts was given no send, so its routes mail nothing"
            )

    def handed(self, link: AccountLink) -> str | None:
        """The link's token for whoever asked for it, where the app hands links
        over; None where it is mailed and told to nobody."""
        return link.token if self.hand_over else None

    async def link(
        self,
        repo: AccessRepo,
        purpose: str,
        login: str,
        *,
        account: AccountModel | None = None,
        name: str | None = None,
        role_ids: Sequence[str] = (),
        scope: str | None = None,
        data: dict[str, Any] | None = None,
        lifetime: datetime.timedelta | None = None,
    ) -> AccountLink:
        """A new link to the address, in place of any open one of its purpose and
        scope that was mailed there before. For an app's own operation, which mails
        it once it has committed. purpose may be the app's own: what following such
        a link does is then all in followed. lifetime is how long this one opens
        anything, where that is not link_lifetime: a link to a new password is
        better short, an invitation waits for whoever is away."""
        _, link = await self.stored_link(
            repo,
            purpose,
            login,
            account=account,
            name=name,
            role_ids=role_ids,
            scope=scope,
            data=data,
            lifetime=lifetime,
        )
        return link

    async def stored_link(
        self,
        repo: AccessRepo,
        purpose: str,
        login: str,
        *,
        account: AccountModel | None = None,
        name: str | None = None,
        role_ids: Sequence[str] = (),
        scope: str | None = None,
        data: dict[str, Any] | None = None,
        lifetime: datetime.timedelta | None = None,
    ) -> tuple[AccountLinkModel, AccountLink]:
        """As link, with the row that keeps it, for what shows it before it is
        followed, as a list of open invitations does."""
        address = AccessService.login_of(login)
        now = ClockPort.now()
        # Row by row, as every link is used up: what watches the links sees it.
        replaced = await repo.session.scalars(
            select(AccountLinkModel).where(
                AccountLinkModel.purpose == purpose,
                AccountLinkModel.login == address,
                AccountLinkModel.scope.is_not_distinct_from(scope),
                AccountLinkModel.used_at.is_(None),
            )
        )
        for before in replaced:
            before.used_at = now
        token = RandomPort.token(_TOKEN_LENGTH)
        expires_at = now + (lifetime or self.link_lifetime)
        called = name.strip() if name else None
        stored = AccountLinkModel(
            purpose=purpose,
            login=address,
            account_id=account.id if account else None,
            name=called,
            role_ids=list(role_ids),
            scope=scope,
            data=data,
            token_hash=digest(token),
            expires_at=expires_at,
        )
        repo.add(stored)
        await repo.flush()
        greeted = called or (account.name if account else None)
        return stored, AccountLink(purpose, address, greeted, token, expires_at, data)

    async def invite(
        self,
        repo: AccessRepo,
        login: str,
        *,
        name: str | None = None,
        role_ids: Sequence[str] = (),
        scope: str | None = None,
        data: dict[str, Any] | None = None,
        lifetime: datetime.timedelta | None = None,
    ) -> AccountLink:
        """An invitation to the address: once it is followed, there is an account
        with that login, which holds the roles, in the scope or everywhere. Whoever
        has an account already is given the roles by following it, and keeps their
        password. Without a name, the invited person says theirs."""
        return await self.link(
            repo,
            "invitation",
            login,
            name=name,
            role_ids=role_ids,
            scope=scope,
            data=data,
            lifetime=lifetime,
        )

    async def invitations(
        self, repo: AccessRepo, scope: str | None = None
    ) -> list[AccountLinkModel]:
        """The invitations not yet followed that give roles in the scope, or
        everywhere: the people a page lists beside those who have an account."""
        found = await repo.session.scalars(
            select(AccountLinkModel)
            .where(
                AccountLinkModel.purpose == "invitation",
                AccountLinkModel.scope.is_not_distinct_from(scope),
                AccountLinkModel.used_at.is_(None),
                AccountLinkModel.expires_at > ClockPort.now(),
            )
            .order_by(AccountLinkModel.login)
        )
        return list(found)

    async def take_back(self, repo: AccessRepo, link: AccountLinkModel) -> None:
        """The link opens nothing any more, as an invitation that was withdrawn."""
        if link.used_at is None:
            link.used_at = ClockPort.now()
            await repo.flush()

    async def open_link(
        self, repo: AccessRepo, token: str, *, to_follow: bool = False
    ) -> tuple[AccountLinkModel, AccountModel | None]:
        """The link the token is of, while it opens anything, and the account it is
        about, where there is one by now: not used, not run out, not a locked
        account's, and not to an address that has become another account's. A link
        about an account opens nothing once the account's owner has chosen a
        password since it was made, so whoever asked for it as them is out with the
        password they knew; and a link to a password opens nothing once the address
        it was mailed to is the account's no more. to_follow holds it until the
        transaction ends, so that of two who follow it at once the second finds it
        used."""
        found_by_token = select(AccountLinkModel).where(
            AccountLinkModel.token_hash == digest(token)
        )
        if to_follow:
            found_by_token = found_by_token.with_for_update()
        found = await repo.session.scalar(found_by_token)
        refusal = NotFoundException("This link is used up or has run out.")
        if (
            found is None
            or found.used_at is not None
            or found.expires_at <= ClockPort.now()
        ):
            raise refusal
        of_address = await repo.account_by_login(found.login)
        if found.account_id is None:
            # A sign-up is for an address that is nobody's yet.
            if found.purpose == "sign_up" and of_address is not None:
                raise refusal
            account = of_address
        else:
            account = await repo.account(found.account_id)
            # A new login that another account took meanwhile.
            taken = of_address is not None and of_address.id != found.account_id
            if account is None or (found.purpose == "login" and taken):
                raise refusal
            chosen_at = account.password_changed_at
            if chosen_at is not None and found.created_at < chosen_at:
                raise refusal
            if found.purpose == "password" and found.login != account.login:
                raise refusal
        if account is not None and account.locked_at is not None:
            raise refusal
        if account is None and found.purpose in ("password", "login"):
            raise refusal
        return found, account

    @staticmethod
    def asks_password(link: AccountLinkModel, account: AccountModel | None) -> bool:
        """Whether whoever follows the link chooses a password: for a new one, and
        for an account that has none."""
        if link.purpose == "login":
            return False
        return (
            link.purpose == "password"
            or account is None
            or account.password_hash is None
        )

    async def follow(
        self,
        repo: AccessRepo,
        token: str,
        *,
        password: str | None = None,
        name: str | None = None,
    ) -> Followed:
        """Does what the link is for, and uses it up: makes the account where there
        is none, with the name the link has or the one given; gives it the password
        where it asks for one; makes the link's address its login where it is for
        that; gives it the link's roles; and then does what the app does on a link
        followed. 404 for a link that opens nothing, 400 on the field where a name
        or a password is asked for and not given."""
        link, account = await self.open_link(repo, token, to_follow=True)
        service = self.access.service(repo)
        asks_password = self.asks_password(link, account)
        if asks_password and not password:
            raise Refused("Choose a password.", {"password": "Choose a password"})
        before = None
        if account is None:
            called = link.name or (name or "").strip()
            if not called:
                raise Refused("Say what you are called.", {"name": "Say your name"})
            account = await service.add_account(link.login, called)
        elif link.purpose == "login":
            before = account.login
            account.login = link.login
            # Another address asked for before is theirs no more to take.
            others = await repo.session.scalars(
                select(AccountLinkModel).where(
                    AccountLinkModel.purpose == "login",
                    AccountLinkModel.account_id == account.id,
                    AccountLinkModel.id != link.id,
                    AccountLinkModel.used_at.is_(None),
                )
            )
            for other in others:
                other.used_at = ClockPort.now()
        if asks_password and password:
            await service.set_password(account, password, by_its_owner=True)
            await repo.end_sessions(account.id)
        for role_id in link.role_ids:
            await service.grant(account.id, role_id, link.scope)
        link.account_id = account.id
        link.used_at = ClockPort.now()
        await repo.flush()
        if self.followed is not None:
            await self.followed(repo, link, account)
        return Followed(account, asks_password, before)


def _invitation(link: AccountLinkModel) -> InvitationDocument:
    return InvitationDocument(
        id=link.id,
        login=link.login,
        name=link.name,
        role_ids=sorted(link.role_ids),
        expires_at=link.expires_at,
    )


async def _document(repo: AccessRepo, account: AccountModel) -> AccountDocument:
    return AccountDocument(
        id=account.id,
        login=account.login,
        name=account.name,
        is_locked=account.locked_at is not None,
        has_password=account.password_hash is not None,
        role_ids=sorted(
            grant.role_id
            for grant in await repo.grants(account.id)
            if grant.scope is None
        ),
    )


def _everywhere(_: Any) -> None:
    """What a request of the people's page is about: no scope, as an account is of
    none."""


# Held everywhere, whatever the app says a request is about: who holds them in a scope
# looks after the people of that scope on a page of the app's own.
_READ = requires(AccountPermission.READ, scope=_everywhere)
_MANAGE = requires(AccountPermission.MANAGE, scope=_everywhere)


async def _known_roles(repo: AccessRepo, role_ids: Sequence[str]) -> None:
    """Refuses, on its field, a role that is none."""
    known = await repo.session.scalars(
        select(RoleModel.id).where(RoleModel.id.in_(role_ids))
    )
    if set(role_ids) - set(known):
        raise Refused("There is no such role.", {"roleIds": "No such role"})


async def _looked_after(repo: AccessRepo) -> bool:
    """Whether anybody looks after people: an account that is not locked holds
    AccountPermission.MANAGE everywhere."""
    found = await repo.session.scalar(
        select(GrantModel.id)
        .join(RoleModel, RoleModel.id == GrantModel.role_id)
        .join(AccountModel, AccountModel.id == GrantModel.account_id)
        .where(
            GrantModel.scope.is_(None),
            AccountModel.locked_at.is_(None),
            RoleModel.permissions.contains([EVERYTHING])
            | RoleModel.permissions.contains([str(AccountPermission.MANAGE)]),
        )
        .limit(1)
    )
    return found is not None


def _accounts_controller(accounts: Accounts) -> type[Controller]:
    access = accounts.access

    async def stored(repo: AccessRepo, account_id: str) -> AccountModel:
        account = await repo.account(account_id)
        if account is None:
            raise NotFoundException()
        return account

    class AccountsController(Controller):
        """The people who have an account, for the page that looks after them."""

        path = "/accounts"
        tags = ("accounts",)
        opt = _READ

        @post("/rows", status_code=200)
        async def list_account_rows(self, data: RowPageRequest) -> AccountRowPage:
            rows = select(
                AccountModel.id,
                AccountModel.login,
                AccountModel.name,
                AccountModel.locked_at,
                AccountModel.last_sign_in_at,
            )
            async with RowPageRepo.open() as pages:
                found, next_cursor = await pages.page(rows, AccountRowSchema, data)
            return AccountRowPage(
                rows=[AccountRowSchema.model_validate(row) for row in found],
                next_cursor=next_cursor,
            )

        @get("/roles")
        async def list_roles(self) -> list[RoleDocument]:
            """The roles an account can be given."""
            async with AccessRepo.open() as repo:
                roles = await repo.session.scalars(
                    select(RoleModel).order_by(RoleModel.name)
                )
                return [RoleDocument.model_validate(role) for role in roles]

        @get("/{account_id:str}")
        async def get_account(self, account_id: str) -> AccountDocument:
            async with AccessRepo.open() as repo:
                return await _document(repo, await stored(repo, account_id))

        @get("/invitations")
        async def list_invitations(self) -> list[InvitationDocument]:
            """The invitations not yet followed, which give roles everywhere."""
            async with AccessRepo.open() as repo:
                return [_invitation(link) for link in await accounts.invitations(repo)]

        @post(opt=_MANAGE)
        async def invite(self, data: InvitationRequest) -> InvitationDocument:
            """Mails the address a link that makes its account once it is followed,
            with a password its owner chooses then and the roles named here. 400 on
            the login where it has an account already, and on the roles where one
            is none. Where the app hands links over, the answer has the link's
            token."""
            async with AccessRepo.open() as repo:
                await _known_roles(repo, data.role_ids)
                login = AccessService.login_of(data.login)
                if await repo.account_by_login(login) is not None:
                    raise Refused(
                        "There is an account for this already.",
                        {"login": "Has an account already"},
                    )
                invitation, link = await accounts.stored_link(
                    repo, "invitation", login, name=data.name, role_ids=data.role_ids
                )
                document = _invitation(invitation)
                await repo.commit()
            await accounts.mail(link)
            document.token = accounts.handed(link)
            return document

        @delete(
            "/invitations/{invitation_id:str}",
            opt=_MANAGE,
        )
        async def withdraw_invitation(self, invitation_id: str) -> None:
            """The invitation's link opens nothing any more."""
            async with AccessRepo.open() as repo:
                found = [
                    link
                    for link in await accounts.invitations(repo)
                    if link.id == invitation_id
                ]
                if not found:
                    raise NotFoundException()
                await accounts.take_back(repo, found[0])
                await repo.commit()

        @put("/{account_id:str}", opt=_MANAGE)
        async def save_account(
            self, request: SignedInRequest, account_id: str, data: AccountSaveRequest
        ) -> AccountDocument:
            """The account's name, whether it is locked, and the roles it holds
            everywhere, as given. A locked account signs in no more, and whoever is
            signed in as it is signed out. Nobody locks themselves out, and nobody
            takes away the last role by which somebody looks after people: 400, on
            the roles, as for a role that is none."""
            async with AccessRepo.open() as repo:
                service = access.service(repo)
                account = await stored(repo, account_id)
                if data.is_locked and account.id == request.user.account_id:
                    raise Refused(
                        "You cannot lock your own account.",
                        {"isLocked": "This is your own account"},
                    )
                await _known_roles(repo, data.role_ids)
                held = {
                    grant.role_id
                    for grant in await repo.grants(account.id)
                    if grant.scope is None
                }
                taken = held - set(data.role_ids)
                looked_after = bool(taken) and await _looked_after(repo)
                account.name = data.name.strip()
                if data.is_locked and account.locked_at is None:
                    await service.lock(account)
                elif not data.is_locked:
                    account.locked_at = None
                for role_id in set(data.role_ids) - held:
                    await service.grant(account.id, role_id)
                for role_id in taken:
                    await service.take_away(account.id, role_id)
                if looked_after and not await _looked_after(repo):
                    raise Refused(
                        "Somebody has to look after people.",
                        {"roleIds": "Nobody else looks after people"},
                    )
                document = await _document(repo, account)
                await repo.commit()
                return document

        @post(
            "/{account_id:str}/link",
            status_code=200,
            opt=_MANAGE,
        )
        async def send_link(self, account_id: str) -> HandedLinkDocument:
            """Mails the account's owner a link to choose a password by: a new one, or
            a first one where the account has none. Where the app hands links over,
            the answer has the link's token."""
            async with AccessRepo.open() as repo:
                account = await stored(repo, account_id)
                if account.locked_at is not None:
                    raise Refused("The account is locked.")
                link = await accounts.link(
                    repo, "password", account.login, account=account
                )
                await repo.commit()
            await accounts.mail(link)
            return HandedLinkDocument(token=accounts.handed(link))

    return AccountsController


def _links_controller(accounts: Accounts) -> type[Controller]:
    access = accounts.access

    def slowed(request: Request[Any, Any, Any]) -> None:
        """429 where the address asked for links too often."""
        host = request.client.host if request.client else None
        try:
            Attempts.take(LINK_FROM_ADDRESS, Attempts.address(host))
        except Attempts.TooManyError as error:
            seconds = int(error.retry_after.total_seconds()) + 1
            raise Refused(
                "Too many requests. Try again later.",
                status_code=HTTP_429_TOO_MANY_REQUESTS,
                code="too_many_attempts",
                headers={"Retry-After": str(seconds)},
            ) from error

    async def mail(link: AccountLink | None) -> None:
        """Mails it, and says nothing of whether it could: the answer is the same
        whether there is an account or not."""
        if link is None:
            return
        try:
            await accounts.mail(link)
        except Exception:
            log.exception("A link could not be mailed")

    def answered(link: AccountLink | None) -> Response[None]:
        """The answer to whoever asked signed out, given before the link is mailed:
        how long a mail takes tells who has an account no more than the answer."""
        return Response(
            None, status_code=HTTP_204_NO_CONTENT, background=BackgroundTask(mail, link)
        )

    class AccountLinksController(Controller):
        """What a person without a session does about their account."""

        path = "/account-links"
        tags = ("accounts",)
        opt = PUBLIC

        @post(status_code=204)
        async def ask_for_link(
            self, request: Request[Any, Any, Any], data: LinkRequest
        ) -> Response[None]:
            """Mails a link to choose a new password by, where the login is an
            account's that is not locked. Answered alike where it is nobody's, so the
            answer does not tell who has an account. 429 after too many."""
            slowed(request)
            async with AccessRepo.open() as repo:
                account = await repo.account_by_login(
                    AccessService.login_of(data.login)
                )
                link = None
                if account is not None and account.locked_at is None:
                    link = await accounts.link(
                        repo, "password", account.login, account=account
                    )
                    await repo.commit()
            return answered(link)

        @post("/login", status_code=204, opt=SIGNED_IN)
        async def ask_for_login(
            self, request: SignedInRequest, data: LoginChangeRequest
        ) -> None:
            """Mails the new address a link that makes it what the signed-in person
            signs in with, once it is followed: until then they sign in as before.
            400 for a wrong password, on its field; 429 after too many. Whether
            another account has the address is told by nothing here."""
            async with AccessRepo.open() as repo:
                service = access.service(repo)
                account = await repo.account(request.user.account_id or "")
                if account is None:
                    raise NotFoundException()
                try:
                    right = await service.password_is_right(account, data.password)
                except AccessService.LockedError as error:
                    seconds = int(error.retry_after.total_seconds()) + 1
                    raise Refused(
                        "Too many wrong passwords. Try again later.",
                        status_code=HTTP_429_TOO_MANY_REQUESTS,
                        code="too_many_attempts",
                        headers={"Retry-After": str(seconds)},
                    ) from error
                if not right:
                    raise Refused(
                        "The password is wrong.", {"password": "Not your password"}
                    )
                if service.login_of(data.login) == account.login:
                    raise Refused(
                        "You sign in with this already.",
                        {"login": "You sign in with this already"},
                    )
                link = await accounts.link(repo, "login", data.login, account=account)
                await repo.commit()
            await accounts.mail(link)

        if accounts.sign_up:

            @post("/sign-up", status_code=204)
            async def sign_up(
                self, request: Request[Any, Any, Any], data: SignUpRequest
            ) -> Response[None]:
                """Mails the address a link that makes the caller's account once it is
                followed, with a password they choose then. Where the login has an
                account already, its owner is mailed a link to a new password
                instead, and the answer is the same. What a new account may do is
                the app's to say, by what it does on a link followed."""
                slowed(request)
                async with AccessRepo.open() as repo:
                    login = AccessService.login_of(data.login)
                    account = await repo.account_by_login(login)
                    if account is None:
                        link = await accounts.link(
                            repo, "sign_up", login, name=data.name
                        )
                    elif account.locked_at is None:
                        link = await accounts.link(
                            repo, "password", login, account=account
                        )
                    else:
                        link = None
                    await repo.commit()
                return answered(link)

        @get("/{token:str}")
        async def get_link(self, token: str) -> LinkDocument:
            """What the link is for, whose, and what following it asks for; 404 once
            it is used up or has run out."""
            async with AccessRepo.open() as repo:
                found, account = await accounts.open_link(repo, token)
                name = found.name or (account.name if account else None)
                return LinkDocument(
                    purpose=found.purpose,
                    login=found.login,
                    name=name,
                    asks_name=name is None,
                    asks_password=accounts.asks_password(found, account),
                )

        @post("/{token:str}", status_code=200)
        async def follow_link(
            self, request: Request[Any, Any, Any], token: str, data: LinkFollowRequest
        ) -> Response[SessionDocument | None]:
            """Does what the link is for, and uses it up. Where it chose the account's
            password, its owner is signed in, and whoever else was signed in as the
            account is signed out; otherwise it answers 204, and whoever followed it
            signs in as they do."""
            async with AccessRepo.open() as repo:
                followed = await accounts.follow(
                    repo, token, password=data.password, name=data.name
                )
                account = followed.account
                changed = None
                if followed.login_before is not None:
                    changed = LoginChanged(
                        followed.login_before, account.login, account.name
                    )
                signed_in = None
                if followed.chose_password:
                    signed_in = await access.service(repo).start_session(
                        account, "link"
                    )
                await repo.commit()
            if changed is not None and accounts.login_changed is not None:
                try:
                    await accounts.login_changed(changed)
                except Exception:
                    log.exception("The address before was not told of a new login")
            if signed_in is None:
                return Response(None, status_code=HTTP_204_NO_CONTENT)
            return Response(
                access.document(signed_in.principal),
                cookies=[access.session_cookie(signed_in.token, request)],
            )

    return AccountLinksController
