"""What the pages send and read of accounts and of the links mailed to them."""

import datetime
from typing import Literal

from pydantic import Field

from skelett.access import PASSWORD_MIN_LENGTH
from skelett.api import ApiSchema

_Login = Field(min_length=3, max_length=320)
_Name = Field(min_length=1, max_length=200)


class AccountRowSchema(ApiSchema):
    """An account as the list of people shows it."""

    id: str
    login: str
    name: str
    locked_at: datetime.datetime | None
    last_sign_in_at: datetime.datetime | None


class AccountRowPage(ApiSchema):
    rows: list[AccountRowSchema]
    next_cursor: str | None


class RoleDocument(ApiSchema):
    id: str
    name: str
    description: str | None


class AccountDocument(ApiSchema):
    """An account with the roles it holds everywhere. Roles held in a scope, such as
    in one organization, are the app's to show and to give, where it shows the scope."""

    id: str
    login: str
    name: str
    is_locked: bool
    # Whether it can sign in with a password yet: an invitation not yet followed
    # leaves it without one.
    has_password: bool
    role_ids: list[str]


class InvitationRequest(ApiSchema):
    login: str = _Login
    name: str = _Name
    role_ids: list[str] = Field(default_factory=list[str])


class AccountSaveRequest(ApiSchema):
    name: str = _Name
    is_locked: bool
    role_ids: list[str]


class LinkRequest(ApiSchema):
    """Whoever forgot their password asks for a link by what they sign in with."""

    login: str = Field(min_length=1, max_length=320)


class SignUpRequest(ApiSchema):
    login: str = _Login
    name: str = _Name


class LinkDocument(ApiSchema):
    """What a link is for and whose it is, for the page that follows it."""

    purpose: Literal["invitation", "password", "sign_up"]
    login: str
    name: str


class LinkPasswordRequest(ApiSchema):
    password: str = Field(min_length=PASSWORD_MIN_LENGTH, max_length=1000)
