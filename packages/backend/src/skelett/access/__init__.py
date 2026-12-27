"""Who is calling, and what they may do: accounts and their sessions, permissions
named in code, roles that hold them in a scope, and API keys that hold them too. An
app makes one Access and says on every route who it is for."""

from skelett.access.access import Access, SignedInRequest
from skelett.access.access_repo import AccessRepo
from skelett.access.access_schema import (
    PASSWORD_MIN_LENGTH,
    HeldSchema,
    PasswordChangeRequest,
    SessionDocument,
    SignInRequest,
)
from skelett.access.access_service import AccessService, SignedIn
from skelett.access.account_model import AccountModel
from skelett.access.api_key_model import ApiKeyModel
from skelett.access.attempts import Attempts
from skelett.access.permission import EVERYTHING, Permission
from skelett.access.policy import (
    PUBLIC,
    SIGNED_IN,
    WITH_FIRST_PASSWORD,
    ScopeOf,
    requires,
)
from skelett.access.principal import Principal, acting_as, current_principal
from skelett.access.role_model import GrantModel, RoleModel
from skelett.access.secrets import digest
from skelett.access.session_model import SessionModel

__all__ = [
    "EVERYTHING",
    "PASSWORD_MIN_LENGTH",
    "PUBLIC",
    "SIGNED_IN",
    "WITH_FIRST_PASSWORD",
    "Access",
    "AccessRepo",
    "AccessService",
    "AccountModel",
    "ApiKeyModel",
    "Attempts",
    "GrantModel",
    "HeldSchema",
    "PasswordChangeRequest",
    "Permission",
    "Principal",
    "RoleModel",
    "ScopeOf",
    "SessionDocument",
    "SessionModel",
    "SignInRequest",
    "SignedIn",
    "SignedInRequest",
    "acting_as",
    "current_principal",
    "digest",
    "requires",
]
