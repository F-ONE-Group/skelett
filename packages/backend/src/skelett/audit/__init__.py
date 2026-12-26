"""Who changed what, from what to what: a trail that is only ever added to. An app
names the models to watch, and every row of them that is made, changed or deleted is
recorded in the transaction that does it. What changes no row, an operation records
itself. The database refuses to change or delete an entry."""

from skelett.audit.access_events import watch_access
from skelett.audit.audit_entry_model import PROTECTION, AuditEntryModel
from skelett.audit.audit_repo import AuditRepo, check_protected
from skelett.audit.audit_schema import AuditEntrySchema
from skelett.audit.recording import record
from skelett.audit.watched import watch

__all__ = [
    "PROTECTION",
    "AuditEntryModel",
    "AuditEntrySchema",
    "AuditRepo",
    "check_protected",
    "record",
    "watch",
    "watch_access",
]
