"""The database under an app: the base its tables are declared on, their ids, the
connection, and the repo its queries live in."""

from skelett.database.alembic_env import run_migrations
from skelett.database.base import (
    BaseWithTimestamps,
    PydanticJSONB,
    RetireMixin,
    RevisionMixin,
    SoftDeleteMixin,
    enum_values,
    id_column,
    id_prefix,
    is_id,
)
from skelett.database.base_repo import BaseRepo
from skelett.database.engine import connect, session_factory
from skelett.database.id import DATABASE_ID_LENGTH, generate_id
from skelett.database.migrate import migrate_database

__all__ = [
    "DATABASE_ID_LENGTH",
    "BaseRepo",
    "BaseWithTimestamps",
    "PydanticJSONB",
    "RetireMixin",
    "RevisionMixin",
    "SoftDeleteMixin",
    "connect",
    "enum_values",
    "generate_id",
    "id_column",
    "id_prefix",
    "is_id",
    "migrate_database",
    "run_migrations",
    "session_factory",
]
