"""The app's answer to who is calling and what they may do."""

from skelett.access import Access
from skelett.accounts import AccountPermission

from datatypes.permissions import CustomerPermission

access = Access([CustomerPermission, AccountPermission], cookie="reference_session")
