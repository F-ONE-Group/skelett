"""Who a route is for. Every route says, in its `opt`, or its controller or router
says it for all of its routes:

    @get("/orders/{order_id:str}", opt=requires(OrderPermission.READ))

and an app with a route that does not say refuses to start."""

from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Any, Literal

from litestar.connection import ASGIConnection

from skelett.access.permission import Permission

# Where a route's policy is, in its opt.
POLICY = "skelett_access"

Connection = ASGIConnection[Any, Any, Any, Any]
# The scope a request is about, such as the organization its path names; None where it
# names none. The app's answer to "where".
ScopeOf = Callable[[Connection], Awaitable[str | None] | str | None]


@dataclass(frozen=True)
class Policy:
    kind: Literal["public", "signed_in", "permission"]
    permission: str | None = None
    anywhere: bool = False
    scope: ScopeOf | None = None
    with_first_password: bool = False


# Anybody, signed in or not: signing in itself, a health check, what another system
# calls with a token of its own that the route checks.
PUBLIC: dict[str, Any] = {POLICY: Policy("public")}
# Whoever is signed in, whatever they hold.
SIGNED_IN: dict[str, Any] = {POLICY: Policy("signed_in")}
# The same, and also while their password is still a first one: what they need in
# order to change it.
WITH_FIRST_PASSWORD: dict[str, Any] = {
    POLICY: Policy("signed_in", with_first_password=True)
}


def requires(
    permission: Permission,
    *,
    anywhere: bool = False,
    scope: ScopeOf | None = None,
) -> dict[str, Any]:
    """Whoever holds the permission: a person by their roles, or a system by its key.
    They hold it in the scope the request is about, or everywhere. scope says where
    this route's request is about, where that differs from the app's usual answer.
    anywhere lets in whoever holds it in any scope at all, for a route that then shows
    only what they may see, by the principal's scopes()."""
    return {
        POLICY: Policy("permission", str(permission), anywhere=anywhere, scope=scope)
    }
