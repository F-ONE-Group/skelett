import datetime
from collections.abc import Mapping
from dataclasses import dataclass, field

from skelett.access.permission import EVERYTHING, Permission


@dataclass(frozen=True)
class Principal:
    """Who a request is from, and what they may do: a person, by their session, or a
    system, by its API key. A guard puts it where a handler reads it, as the request's
    user.

    A permission is held in a scope: a part of the app's data that the app names, such
    as an organization's id, or everywhere, which is the scope None."""

    # What the pages call them; a key's name.
    name: str
    permissions: Mapping[str | None, frozenset[str]] = field(
        default_factory=dict[str | None, frozenset[str]]
    )
    # A person: their account and session, and what they sign in with.
    account_id: str | None = None
    session_id: str | None = None
    login: str | None = None
    # Whether their password is still the first one, which somebody else set: they
    # change it before anything else.
    has_first_password: bool = False
    expires_at: datetime.datetime | None = None
    # A system: its key.
    api_key_id: str | None = None

    def may(self, permission: Permission | str, scope: str | None = None) -> bool:
        """Whether they hold the permission in the scope: there, or everywhere. Without
        a scope, only everywhere counts."""
        held = self.permissions.get(None, frozenset())
        if scope is not None:
            held = held | self.permissions.get(scope, frozenset())
        return EVERYTHING in held or str(permission) in held

    def scopes(self, permission: Permission | str) -> set[str] | None:
        """The scopes they hold the permission in, for a list that shows what they may
        see; None where they hold it everywhere."""
        if self.may(permission):
            return None
        return {
            scope
            for scope, held in self.permissions.items()
            if scope is not None and (EVERYTHING in held or str(permission) in held)
        }
