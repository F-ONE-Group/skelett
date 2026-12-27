"""Accounts as people come by them and as they are looked after: a link mailed to an
address, which whoever follows it shows to be theirs, for an invitation, a sign-up
where an app lets people, a new password and a new address to sign in with; and the
routes of the page that manages people and their roles. An app with nothing to mail
with hands a link to whoever asked for it there, to pass on. Optional, on top of
skelett.access: an app whose accounts are made another way takes sessions alone."""

from skelett.accounts.account_link_model import AccountLinkModel
from skelett.accounts.accounts import (
    AccountLink,
    AccountPermission,
    Accounts,
    LoginChanged,
)
from skelett.accounts.accounts_schema import (
    AccountDocument,
    AccountRowPage,
    AccountRowSchema,
    AccountSaveRequest,
    HandedLinkDocument,
    InvitationDocument,
    InvitationRequest,
    LinkDocument,
    LinkFollowRequest,
    LinkRequest,
    LoginChangeRequest,
    RoleDocument,
    SignUpRequest,
)

__all__ = [
    "AccountDocument",
    "AccountLink",
    "AccountLinkModel",
    "AccountPermission",
    "AccountRowPage",
    "AccountRowSchema",
    "AccountSaveRequest",
    "Accounts",
    "HandedLinkDocument",
    "InvitationDocument",
    "InvitationRequest",
    "LinkDocument",
    "LinkFollowRequest",
    "LinkRequest",
    "LoginChangeRequest",
    "LoginChanged",
    "RoleDocument",
    "SignUpRequest",
]
