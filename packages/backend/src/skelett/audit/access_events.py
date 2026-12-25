from skelett.access import (
    AccountModel,
    ApiKeyModel,
    GrantModel,
    RoleModel,
    SessionModel,
)
from skelett.audit.watched import watch


def watch_access() -> None:
    """Records who was given what: accounts, with a changed password as changed and
    no more, roles and their permissions, who holds which role where, the API's keys,
    and each sign-in and sign-out. An auditor asks who could do what, and since when."""
    watch(
        AccountModel,
        "account",
        label="login",
        left_out={"last_sign_in_at"},
        redacted={"password_hash"},
    )
    watch(RoleModel, "role", label="name")
    watch(
        GrantModel,
        "grant",
        scope="scope",
        parent=("account", "account_id"),
        created_as="granted",
        deleted_as="taken_away",
    )
    watch(
        ApiKeyModel,
        "api_key",
        label="name",
        scope="scope",
        left_out={"last_used_at"},
        redacted={"secret_hash"},
        created_as="issued",
    )
    watch(
        SessionModel,
        "session",
        parent=("account", "account_id"),
        left_out={"token_hash", "expires_at"},
        created_as="signed_in",
        deleted_as="signed_out",
    )
