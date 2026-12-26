import datetime
import logging
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Any, Literal

from litestar import Controller, Request, Response, get, post, put
from litestar.exceptions import NotFoundException
from litestar.status_codes import HTTP_429_TOO_MANY_REQUESTS
from sqlalchemy import select, update

from skelett.access import (
    PUBLIC,
    Access,
    AccessRepo,
    AccessService,
    AccountModel,
    Attempts,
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
    InvitationRequest,
    LinkDocument,
    LinkPasswordRequest,
    LinkRequest,
    RoleDocument,
    SignUpRequest,
)
from skelett.api import Refused
from skelett.ports import ClockPort, RandomPort
from skelett.rows import RowPageRepo, RowPageRequest

log = logging.getLogger(__name__)

Purpose = Literal["invitation", "password", "sign_up"]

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
    """What the app mails: to whom, what for, and the token its link carries. The app
    writes the mail and the link, to the page of its own that follows it."""

    purpose: Purpose
    login: str
    name: str
    token: str
    expires_at: datetime.datetime


class Accounts:
    """How people come by an account and how accounts are looked after, for an app
    that takes it:

        accounts = Accounts(access, send=mail_account_link)

        create_app(routes=[accounts.controller, …], …)

    send is the app's: it mails the link, by whatever the app mails with. sign_up
    lets anybody make an account of their own, which is theirs once they followed the
    link mailed to them; without it an account is made by invitation alone.

    Under /accounts are the routes of the page that manages people, for whoever holds
    AccountPermission, and under /account-links what a person without a session
    does: asking for a link, and choosing a password by one."""

    def __init__(
        self,
        access: Access,
        *,
        send: Callable[[AccountLink], Awaitable[None]],
        link_lifetime: datetime.timedelta = datetime.timedelta(days=3),
        sign_up: bool = False,
    ) -> None:
        self.access = access
        self.send = send
        self.link_lifetime = link_lifetime
        self.sign_up = sign_up
        self.controller = _accounts_controller(self)
        self.link_controller = _links_controller(self)

    async def invite(
        self, repo: AccessRepo, login: str, name: str, role_ids: list[str]
    ) -> tuple[AccountModel, AccountLink]:
        """A new account without a password, holding the roles everywhere, and the
        link that lets its owner choose one. For an app's own operation, which mails
        the link once it has committed."""
        service = self.access.service(repo)
        try:
            account = await service.add_account(login, name)
        except AccessService.TakenError as error:
            raise Refused(
                "There is an account for this already.",
                {"login": "Has an account already"},
            ) from error
        for role_id in role_ids:
            await service.grant(account.id, role_id)
        return account, await self.link(repo, account, "invitation")

    async def link(
        self, repo: AccessRepo, account: AccountModel, purpose: Purpose
    ) -> AccountLink:
        """A new link for the account, in place of any it was sent before."""
        now = ClockPort.now()
        await repo.session.execute(
            update(AccountLinkModel)
            .where(
                AccountLinkModel.account_id == account.id,
                AccountLinkModel.used_at.is_(None),
            )
            .values(used_at=now)
        )
        token = RandomPort.token(_TOKEN_LENGTH)
        expires_at = now + self.link_lifetime
        repo.add(
            AccountLinkModel(
                account_id=account.id,
                purpose=purpose,
                token_hash=digest(token),
                expires_at=expires_at,
            )
        )
        await repo.flush()
        return AccountLink(purpose, account.login, account.name, token, expires_at)

    async def followed(
        self, repo: AccessRepo, token: str
    ) -> tuple[AccountLinkModel, AccountModel]:
        """The link the token is of and its account, while it opens anything: not
        used, not run out, and not a locked account's."""
        found = await repo.session.scalar(
            select(AccountLinkModel).where(AccountLinkModel.token_hash == digest(token))
        )
        account = found and await repo.account(found.account_id)
        if (
            found is None
            or account is None
            or found.used_at is not None
            or found.expires_at <= ClockPort.now()
            or account.locked_at is not None
        ):
            raise NotFoundException("This link is used up or has run out.")
        return found, account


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
        opt = requires(AccountPermission.READ)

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

        @post(opt=requires(AccountPermission.MANAGE))
        async def invite(self, data: InvitationRequest) -> AccountDocument:
            """Makes the account and mails its owner a link to choose a password by.
            400 on the login where it has an account already."""
            async with AccessRepo.open() as repo:
                account, link = await accounts.invite(
                    repo, data.login, data.name, data.role_ids
                )
                document = await _document(repo, account)
                await repo.commit()
            await accounts.send(link)
            return document

        @put("/{account_id:str}", opt=requires(AccountPermission.MANAGE))
        async def save_account(
            self, request: SignedInRequest, account_id: str, data: AccountSaveRequest
        ) -> AccountDocument:
            """The account's name, whether it is locked, and the roles it holds
            everywhere, as given. A locked account signs in no more, and whoever is
            signed in as it is signed out. Nobody locks themselves out."""
            async with AccessRepo.open() as repo:
                service = access.service(repo)
                account = await stored(repo, account_id)
                if data.is_locked and account.id == request.user.account_id:
                    raise Refused(
                        "You cannot lock your own account.",
                        {"isLocked": "This is your own account"},
                    )
                account.name = data.name.strip()
                if data.is_locked and account.locked_at is None:
                    await service.lock(account)
                elif not data.is_locked:
                    account.locked_at = None
                held = {
                    grant.role_id
                    for grant in await repo.grants(account.id)
                    if grant.scope is None
                }
                for role_id in set(data.role_ids) - held:
                    await service.grant(account.id, role_id)
                for role_id in held - set(data.role_ids):
                    await service.take_away(account.id, role_id)
                document = await _document(repo, account)
                await repo.commit()
                return document

        @post(
            "/{account_id:str}/link",
            status_code=204,
            opt=requires(AccountPermission.MANAGE),
        )
        async def send_link(self, account_id: str) -> None:
            """Mails the account's owner a link again: the invitation while they have
            no password, a link to choose a new one after."""
            async with AccessRepo.open() as repo:
                account = await stored(repo, account_id)
                if account.locked_at is not None:
                    raise Refused("The account is locked.")
                link = await accounts.link(
                    repo,
                    account,
                    "invitation" if account.password_hash is None else "password",
                )
                await repo.commit()
            await accounts.send(link)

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
            await accounts.send(link)
        except Exception:
            log.exception("A link could not be mailed")

    class AccountLinksController(Controller):
        """What a person without a session does about their account."""

        path = "/account-links"
        tags = ("accounts",)
        opt = PUBLIC

        @post(status_code=204)
        async def ask_for_link(
            self, request: Request[Any, Any, Any], data: LinkRequest
        ) -> None:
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
                    link = await accounts.link(repo, account, "password")
                    await repo.commit()
            await mail(link)

        if accounts.sign_up:

            @post("/sign-up", status_code=204)
            async def sign_up(
                self, request: Request[Any, Any, Any], data: SignUpRequest
            ) -> None:
                """Makes an account of the caller's own and mails them the link that
                makes it theirs. Where the login has an account already, its owner
                is mailed a link to a new password instead, and the answer is the
                same. What a new account may do is the app's to say, by the roles it
                gives it then."""
                slowed(request)
                async with AccessRepo.open() as repo:
                    service = access.service(repo)
                    account = await repo.account_by_login(service.login_of(data.login))
                    if account is None:
                        account = await service.add_account(data.login, data.name)
                        link = await accounts.link(repo, account, "sign_up")
                    elif account.locked_at is None:
                        link = await accounts.link(repo, account, "password")
                    else:
                        link = None
                    await repo.commit()
                await mail(link)

        @get("/{token:str}")
        async def get_link(self, token: str) -> LinkDocument:
            """What the link is for and whose; 404 once it is used up or has run out."""
            async with AccessRepo.open() as repo:
                found, account = await accounts.followed(repo, token)
                return LinkDocument(
                    purpose=found.purpose,  # pyright: ignore[reportArgumentType]
                    login=account.login,
                    name=account.name,
                )

        @post("/{token:str}", status_code=200)
        async def choose_password(
            self, request: Request[Any, Any, Any], token: str, data: LinkPasswordRequest
        ) -> Response[SessionDocument]:
            """Gives the link's account the password and signs its owner in. The link
            is used up, and whoever else was signed in as the account is signed out."""
            async with AccessRepo.open() as repo:
                service = access.service(repo)
                found, account = await accounts.followed(repo, token)
                await service.set_password(account, data.password, by_its_owner=True)
                found.used_at = ClockPort.now()
                await repo.end_sessions(account.id)
                signed_in = await service.start_session(account, "link")
                await repo.commit()
            return Response(
                access.document(signed_in.principal),
                cookies=[access.session_cookie(signed_in.token, request)],
            )

    return AccountLinksController
