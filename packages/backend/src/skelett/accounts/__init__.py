"""Accounts as people come by them and as they are looked after: an invitation, a new
password by a mailed link, signing up where an app lets people, and the routes of
the page that manages people and their roles. Optional, on top of skelett.access: an
app whose accounts come from elsewhere, such as its employees' records, takes
sessions alone."""

from skelett.accounts.account_link_model import AccountLinkModel
from skelett.accounts.accounts import AccountLink, AccountPermission, Accounts
from skelett.accounts.accounts_schema import (
    AccountDocument,
    AccountRowPage,
    AccountRowSchema,
    AccountSaveRequest,
    InvitationRequest,
    LinkDocument,
    LinkPasswordRequest,
    LinkRequest,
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
    "InvitationRequest",
    "LinkDocument",
    "LinkPasswordRequest",
    "LinkRequest",
    "RoleDocument",
    "SignUpRequest",
]
