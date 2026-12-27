import datetime
import inspect
from math import ceil
from typing import Any

from litestar import Controller, Litestar, Request, Response, delete, get, post, put
from litestar.datastructures import Cookie
from litestar.exceptions import ImproperlyConfiguredException
from litestar.handlers import BaseRouteHandler, HTTPRouteHandler
from litestar.routes import HTTPRoute
from litestar.status_codes import (
    HTTP_401_UNAUTHORIZED,
    HTTP_403_FORBIDDEN,
    HTTP_429_TOO_MANY_REQUESTS,
)

from skelett.access.access_repo import AccessRepo
from skelett.access.access_schema import (
    HeldSchema,
    PasswordChangeRequest,
    SessionDocument,
    SignInRequest,
)
from skelett.access.access_service import AccessService, written_out
from skelett.access.permission import Permission, catalog
from skelett.access.policy import (
    POLICY,
    PUBLIC,
    WITH_FIRST_PASSWORD,
    Connection,
    Policy,
    ScopeOf,
)
from skelett.access.principal import Principal, set_current_principal
from skelett.api import Refused

SignedInRequest = Request[Principal, Any, Any]


class Access:
    """An app's answer to who is calling and what they may do. The app makes one, of
    its permissions and of where a request is about, and gives Litestar three things
    of it:

        access = Access([OrderPermission, CustomerPermission], cookie="tms_session")

        app = Litestar(
            route_handlers=[Router("/api", route_handlers=[access.controller, …])],
            guards=[access.guard],
            on_startup=[access.check_routes],
        )

    The guard asks every route's policy (requires, SIGNED_IN, PUBLIC) and puts the
    Principal where the handler reads it, as request.user. The controller is
    /session: signing in and out, who is signed in, and changing one's password.
    check_routes stops an app with a route that names no policy. An app whose API's
    description is read by those who hold its roles adds describe_routes, which says
    each route's policy there."""

    def __init__(
        self,
        permissions: list[type[Permission]],
        *,
        cookie: str,
        cookie_path: str = "/api",
        session_lifetime: datetime.timedelta = datetime.timedelta(hours=12),
        scope: ScopeOf | None = None,
    ) -> None:
        self.catalog = catalog(permissions)
        self.cookie = cookie
        self.cookie_path = cookie_path
        self.session_lifetime = session_lifetime
        # Where a request is about, unless its route says otherwise.
        self.scope = scope
        self.controller = _session_controller(self)

    def service(self, repo: AccessRepo) -> AccessService:
        """The service on the repo's session, for an app's own operations."""
        return AccessService(repo, self.session_lifetime)

    def document(self, principal: Principal) -> SessionDocument:
        assert principal.account_id and principal.login and principal.expires_at
        return SessionDocument(
            account_id=principal.account_id,
            login=principal.login,
            name=principal.name,
            has_first_password=principal.has_first_password,
            held=[
                HeldSchema(scope=scope, permissions=written_out(held, self.catalog))
                for scope, held in sorted(
                    principal.permissions.items(), key=lambda item: item[0] or ""
                )
            ],
            expires_at=principal.expires_at,
        )

    def session_cookie(self, token: str, request: Request[Any, Any, Any]) -> Cookie:
        """The cookie a new session's token goes into, which the pages' requests carry."""
        return Cookie(
            key=self.cookie,
            value=token,
            max_age=int(self.session_lifetime.total_seconds()),
            path=self.cookie_path,
            # Not readable by the pages' scripts.
            httponly=True,
            # Over https alone wherever the browser reached the app so: the edge says
            # how it was reached, and without an edge the request says it itself.
            secure=request.headers.get("x-forwarded-proto", request.url.scheme)
            == "https",
            # Not sent with requests other sites make, but for following a link here.
            samesite="lax",
        )

    async def guard(self, connection: Connection, handler: BaseRouteHandler) -> None:
        policy = handler.opt.get(POLICY)
        if not isinstance(policy, Policy):
            raise ImproperlyConfiguredException(
                f"{handler.handler_name} names no policy"
            )
        set_current_principal(None)
        if policy.kind == "public":
            return
        principal = await self._principal(connection)
        set_current_principal(principal)
        if principal is None:
            raise Refused(
                "Sign in.", status_code=HTTP_401_UNAUTHORIZED, code="signed_out"
            )
        if principal.has_first_password and not policy.with_first_password:
            raise Refused(
                "Change your password first.",
                status_code=HTTP_403_FORBIDDEN,
                code="first_password",
            )
        connection.scope["user"] = principal
        if policy.permission is None:
            return
        where = policy.scope or self.scope
        scope = where(connection) if where else None
        if inspect.isawaitable(scope):
            scope = await scope
        if principal.may(policy.permission, scope):
            return
        if policy.anywhere and principal.scopes(policy.permission) != set():
            return
        raise Refused(
            "You may not do this.", status_code=HTTP_403_FORBIDDEN, code="not_allowed"
        )

    async def _principal(self, connection: Connection) -> Principal | None:
        """A system by its key, Authorization: Bearer <key>, else a person by the
        session their browser's cookie names."""
        scheme, _, value = connection.headers.get("authorization", "").partition(" ")
        key = value.strip() if scheme.lower() == "bearer" else ""
        token = connection.cookies.get(self.cookie)
        if not key and not token:
            return None
        async with AccessRepo.open() as repo:
            service = self.service(repo)
            if key:
                principal = await service.principal_of_key(key)
                await repo.commit()
                return principal
            return await service.principal_of_session(token or "")

    def check_routes(self, app: Litestar) -> None:
        """Stops the app where a route names no policy: who a route is for is said, and
        never left to a default. The API's own description is anybody's."""
        config = app.openapi_config
        described = config and (
            config.openapi_router.path
            if config.openapi_router
            else config.path or "/schema"
        )

        def describes(path: str, handler: BaseRouteHandler) -> bool:
            """Whether the handler is one Litestar made to serve the description: at
            its path or below, and of Litestar's own code. A route of the app's that
            is there too, or beside it as /schemas is, says who it is for."""
            if not described:
                return False
            below = described.rstrip("/") + "/"
            return (path == described or path.startswith(below)) and str(
                handler.fn.__module__
            ).startswith("litestar.")

        unsaid: list[str] = []
        for route in app.routes:
            handlers = (
                route.route_handlers
                if isinstance(route, HTTPRoute)
                else [route.route_handler]
            )
            for handler in handlers:
                if isinstance(handler.opt.get(POLICY), Policy):
                    continue
                # What Litestar answers itself and nobody wrote: what a browser asks
                # before a request from another site, and the API's description.
                asks_what_is_allowed = (
                    isinstance(handler, HTTPRouteHandler)
                    and handler.http_methods == {"OPTIONS"}
                    and handler.handler_name == "options_handler"
                )
                if asks_what_is_allowed or describes(route.path, handler):
                    handler.opt.update(PUBLIC)
                else:
                    unsaid.append(f"{handler.handler_name} ({route.path})")
        if unsaid:
            raise ImproperlyConfiguredException(
                "Every route says who it is for, with requires(…), SIGNED_IN or "
                "PUBLIC in its opt. These do not: " + ", ".join(sorted(unsaid))
            )

    def describe_routes(self, app: Litestar) -> None:
        """Says each route's policy in the API's description: the permission it asks
        for, after what the route says of itself, and that it takes a session or a
        key, by the security schemes `session` and `key`, which the app's description
        declares, as create_app's does. An app whose description is written for
        somebody else, such as its customers' developers, leaves this out and says
        there what they need."""
        config = app.openapi_config
        for route in app.routes:
            if not isinstance(route, HTTPRoute):
                continue
            for handler in route.route_handlers:
                policy = handler.opt.get(POLICY)
                if isinstance(policy, Policy):
                    _describe(
                        handler, policy, bool(config and config.use_handler_docstrings)
                    )


def _describe(handler: HTTPRouteHandler, policy: Policy, with_docstring: bool) -> None:
    """Says the route's policy in the API's description, after what the route says of
    itself."""
    if policy.kind == "public":
        who = "For anybody, signed in or not."
    elif policy.permission is None:
        who = "For whoever is signed in, and for any key."
    elif policy.anywhere:
        who = f"Requires the permission `{policy.permission}`, held in any scope."
    else:
        who = f"Requires the permission `{policy.permission}`."
    said = handler.description or (inspect.getdoc(handler.fn) if with_docstring else "")
    # Said once, however often the app is started on the same handlers, as tests do.
    if said and said.endswith(who):
        return
    handler.description = f"{said}\n\n{who}" if said else who
    if policy.kind != "public":
        handler.security = [{"session": []}, {"key": []}]


def _session_controller(access: Access) -> type[Controller]:
    class SessionController(Controller):
        """A person's session: signing in sets the cookie that the pages' requests
        then carry, signing out ends the session and takes the cookie back."""

        path = "/session"
        tags = ("session",)

        @post(status_code=200, opt=PUBLIC)
        async def sign_in(
            self, request: Request[Any, Any, Any], data: SignInRequest
        ) -> Response[SessionDocument]:
            """401 for a wrong login or password; 429, with Retry-After, after too many
            wrong passwords for the account or from the address the request came
            from."""
            async with AccessRepo.open() as repo:
                try:
                    signed_in = await access.service(repo).sign_in(
                        data.login,
                        data.password,
                        request.client.host if request.client else None,
                    )
                except AccessService.LockedError as error:
                    seconds = ceil(error.retry_after.total_seconds())
                    refusal = Refused(
                        "Too many wrong passwords. Try again later.",
                        status_code=HTTP_429_TOO_MANY_REQUESTS,
                        code="too_many_attempts",
                        headers={"Retry-After": str(seconds)},
                    )
                    raise refusal from error
                if signed_in is None:
                    raise Refused(
                        "The login or the password is wrong.",
                        status_code=HTTP_401_UNAUTHORIZED,
                        code="wrong_credentials",
                    )
                await repo.commit()
            return Response(
                access.document(signed_in.principal),
                cookies=[access.session_cookie(signed_in.token, request)],
            )

        @get(opt=WITH_FIRST_PASSWORD)
        async def get_session(self, request: SignedInRequest) -> SessionDocument:
            return access.document(_person(request.user))

        @put("/password", status_code=204, opt=WITH_FIRST_PASSWORD)
        async def change_password(
            self, request: SignedInRequest, data: PasswordChangeRequest
        ) -> None:
            """400 for a wrong current password, on its field, and for a new one that
            is the current one, which changes nothing; 429 after too many. Their other
            sessions end: whoever else was signed in as them is signed out."""
            person = _person(request.user)
            async with AccessRepo.open() as repo:
                service = access.service(repo)
                account = await repo.account(person.account_id or "")
                assert account is not None
                try:
                    right = await service.password_is_right(account, data.current)
                except AccessService.LockedError as error:
                    seconds = ceil(error.retry_after.total_seconds())
                    refusal = Refused(
                        "Too many wrong passwords. Try again later.",
                        status_code=HTTP_429_TOO_MANY_REQUESTS,
                        code="too_many_attempts",
                        headers={"Retry-After": str(seconds)},
                    )
                    raise refusal from error
                if not right:
                    raise Refused(
                        "The password is wrong.", {"current": "Not your password"}
                    )
                if data.new == data.current:
                    raise Refused(
                        "Choose a password other than the one you have.",
                        {"new": "The password you have"},
                    )
                await service.set_password(account, data.new, by_its_owner=True)
                await repo.end_sessions(account.id, but=person.session_id)
                await repo.commit()

        @delete(opt=WITH_FIRST_PASSWORD)
        async def sign_out(self, request: SignedInRequest) -> Response[None]:
            async with AccessRepo.open() as repo:
                await repo.end_session(_person(request.user).session_id or "")
                await repo.commit()
            response = Response(None, status_code=204)
            response.delete_cookie(access.cookie, path=access.cookie_path)
            return response

    return SessionController


def _person(principal: Principal) -> Principal:
    """The principal, where it is a person: a key has no session to read or end."""
    if principal.account_id is None:
        raise Refused(
            "Only a signed-in person has a session.",
            status_code=HTTP_403_FORBIDDEN,
            code="not_allowed",
        )
    return principal
