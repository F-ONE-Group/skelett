"""Who changed what, from what to what: a trail that is only ever added to. An app
names the models to watch, and every row of them that is made, changed or deleted is
recorded in the transaction that does it. What changes no row, an operation records
itself. The database refuses to change an entry, to delete one while it is kept, which
is for ever unless the app says for how many years, and to empty the trail."""

from skelett.audit.access_events import watch_access
from skelett.audit.audit_entry_model import AuditEntryModel, protection
from skelett.audit.audit_repo import AuditRepo, check_protected
from skelett.audit.audit_schema import AuditEntrySchema
from skelett.audit.recording import record
from skelett.audit.watched import watch

__all__ = [
    "AuditEntryModel",
    "AuditEntrySchema",
    "AuditRepo",
    "check_protected",
    "protection",
    "record",
    "watch",
    "watch_access",
]
