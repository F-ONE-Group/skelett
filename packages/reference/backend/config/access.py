"""The app's answer to who is calling and what they may do."""

from skelett.access import Access

from datatypes.permissions import CustomerPermission

access = Access([CustomerPermission], cookie="reference_session")
