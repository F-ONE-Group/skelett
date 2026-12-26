"""What may be done, by name. An app names its permissions in code, an enum for each
resource:

    class OrderPermission(Permission):
        READ = "order.read"
        RELEASE = "order.release"

A route says which one it asks for, a role holds a set of them, and an API key another.
The names are the app's contract with its roles and keys: one that is stored is not
renamed without a migration."""

from enum import StrEnum

# In a role's or a key's set: every permission the app names, now and later.
EVERYTHING = "*"


class Permission(StrEnum):
    """The base of an app's permission enums."""


def catalog(enums: list[type[Permission]]) -> list[str]:
    """Every permission the enums name, in their order. A name said twice is a mistake
    in the app, and stops it."""
    names = [str(member) for enum in enums for member in enum]
    twice = sorted({name for name in names if names.count(name) > 1})
    if twice or EVERYTHING in names:
        raise ValueError(
            f"Permissions are named once, and none is {EVERYTHING}: {twice}"
        )
    return names
