"""What every table of an app is declared on. An app's models and skelett's own share
this base, and so one metadata: the app's Alembic writes the migrations for both."""

import datetime
import enum
from typing import Any, TypeVar

from advanced_alchemy.base import AdvancedDeclarativeBase
from pydantic import TypeAdapter
from sqlalchemy import DateTime, Dialect, Integer, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, MappedColumn, declared_attr, mapped_column
from sqlalchemy.types import TypeDecorator
from typing_extensions import TypeForm

from skelett.database.id import DATABASE_ID_LENGTH, RANDOM_PART, generate_id
from skelett.ports import ClockPort


def id_column(prefix: str) -> MappedColumn[str]:
    """A model's primary key, given as the row is made: the prefix says what the row is,
    in four lower-case letters or digits."""
    return mapped_column(
        String(DATABASE_ID_LENGTH),
        primary_key=True,
        default=lambda: generate_id(prefix),
        info={"id_prefix": prefix},
    )


def id_prefix(model: type["BaseWithTimestamps"]) -> str | None:
    """The prefix of the model's generated ids, such as "ordr"; None without an id."""
    column = model.__table__.columns.get("id")
    return None if column is None else column.info.get("id_prefix")


def is_id(model: type["BaseWithTimestamps"], value: str) -> bool:
    """Whether the value can be an id of the model's: its prefix, an underscore, and
    ten of the characters ids are written in. A route that stores a new record under
    the id its page made asks here first, and answers what is no id as it answers an
    id nothing is stored under."""
    prefix = id_prefix(model)
    return (
        prefix is not None
        and value.startswith(f"{prefix}_")
        and RANDOM_PART.fullmatch(value, len(prefix) + 1) is not None
    )


T = TypeVar("T")


def enum_values(enum_type: type[enum.Enum]) -> list[str]:
    """Persist domain enum values rather than Python member names in SQL columns."""
    return [str(member.value) for member in enum_type]


class PydanticJSONB(TypeDecorator[T]):
    """JSONB holding a Pydantic type, such as a schema or a union of them: dumped as
    JSON when written, validated into the type when read."""

    impl = JSONB
    cache_ok = True

    def __init__(self, schema: TypeForm[T]) -> None:
        super().__init__()
        # Named as the argument, so SQLAlchemy's statement cache keys on it.
        self.schema = schema
        self._adapter: TypeAdapter[T] = TypeAdapter(schema)

    def process_bind_param(self, value: T | None, dialect: Dialect) -> Any:
        return None if value is None else self._adapter.dump_python(value, mode="json")

    def process_result_value(self, value: Any, dialect: Dialect) -> T | None:
        return None if value is None else self._adapter.validate_python(value)


class BaseWithTimestamps(AdvancedDeclarativeBase):
    __abstract__ = True

    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        default=ClockPort.now,
        nullable=False,
    )
    updated_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        default=ClockPort.now,
        onupdate=ClockPort.now,
        nullable=False,
    )


class SoftDeleteMixin:
    deleted_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class RetireMixin:
    retired_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class RevisionMixin:
    """A record that people edit and save whole. Its revision counts its saves: the
    record is read with it, and saved with the one it was read with (skelett.api's
    same_revision), so of two people who opened the same record the second to save is
    told, and overwrites nothing. A new record's page read none, and says so with
    None. The database counts it on, and refuses a save that another overtook
    between this one's read and its write."""

    revision: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    @declared_attr.directive
    @classmethod
    def __mapper_args__(cls) -> dict[str, Any]:
        return {"version_id_col": cls.revision}
