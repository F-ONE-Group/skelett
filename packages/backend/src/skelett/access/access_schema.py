"""What the pages send and read of who is signed in."""

import datetime

from pydantic import Field

from skelett.api import ApiSchema

# The shortest password a person may choose.
PASSWORD_MIN_LENGTH = 10


class SignInRequest(ApiSchema):
    login: str = Field(min_length=1, max_length=320)
    password: str = Field(min_length=1, max_length=1000)


class PasswordChangeRequest(ApiSchema):
    """A new password of the signed-in person's own choosing, confirmed by the one
    they have."""

    current: str = Field(min_length=1, max_length=1000)
    new: str = Field(min_length=PASSWORD_MIN_LENGTH, max_length=1000)


class HeldSchema(ApiSchema):
    """The permissions held in one scope; everywhere where the scope is null."""

    scope: str | None
    permissions: list[str]


class SessionDocument(ApiSchema):
    """Who is signed in, what they may do where, and until when. The pages show and
    hide by it (@f-one/skelett/access); the API decides again on every request."""

    account_id: str
    login: str
    name: str
    # Whether the password is still one somebody else set: the pages ask for a new
    # one before anything else, and the API answers nothing else until then.
    has_first_password: bool
    # Each by its name in the app's catalog, a role's "*" written out.
    held: list[HeldSchema]
    expires_at: datetime.datetime
