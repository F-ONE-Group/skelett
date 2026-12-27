"""What the pages send and read of accounts and of the links mailed to them."""

import datetime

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
    # Whether it can sign in with a password: an account that signs in another way,
    # or was made without one, has none.
    has_password: bool
    role_ids: list[str]


class InvitationRequest(ApiSchema):
    login: str = _Login
    # What the account will be called. Left out, the invited person says it.
    name: str | None = Field(default=None, min_length=1, max_length=200)
    role_ids: list[str] = Field(default_factory=list[str])


class InvitationDocument(ApiSchema):
    """An invitation not yet followed: there is no account of it until it is."""

    id: str
    login: str
    name: str | None
    role_ids: list[str]
    expires_at: datetime.datetime
    # Its link's token, in the answer to inviting alone, and only where the app hands
    # links over: whoever invited passes the link on.
    token: str | None = None


class HandedLinkDocument(ApiSchema):
    """What became of a link a signed-in person asked for on the people's page: mailed,
    or theirs to pass on, where the app hands links over."""

    # The link's token where it is handed over; None where it was mailed.
    token: str | None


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


class LoginChangeRequest(ApiSchema):
    """A signed-in person asks to sign in with another address, and shows by their
    password that it is them who asks."""

    login: str = _Login
    password: str = Field(min_length=1, max_length=1000)


class LinkDocument(ApiSchema):
    """What a link is for and whose it is, for the page that follows it."""

    # invitation, password, sign_up or login, or a purpose of the app's own.
    purpose: str
    login: str
    # None where nobody said yet what the account is called.
    name: str | None
    # What whoever follows it is asked for: a name where the link makes an account
    # and has none, a password where the account has none or chooses a new one.
    asks_name: bool
    asks_password: bool


class LinkFollowRequest(ApiSchema):
    password: str | None = Field(
        default=None, min_length=PASSWORD_MIN_LENGTH, max_length=1000
    )
    name: str | None = Field(default=None, min_length=1, max_length=200)
