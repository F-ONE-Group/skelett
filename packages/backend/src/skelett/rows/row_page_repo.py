import base64
import datetime
import enum
import json
import re
from collections.abc import Sequence
from decimal import Decimal
from typing import Any, TypeAlias

from pydantic import BaseModel
from sqlalchemy import (
    BigInteger,
    ColumnElement,
    Enum,
    Row,
    Select,
    SmallInteger,
    String,
    and_,
    or_,
)
from sqlalchemy import literal as bound
from sqlalchemy.types import NullType

from skelett.api import Refused
from skelett.database import BaseRepo
from skelett.rows.row_page_schema import (
    RowComparisonSchema,
    RowPageRequest,
)

# A list: a query selecting the fields of its row, whatever their types.
RowSelect: TypeAlias = Select[*tuple[Any, ...]]

# Text sorts as the browser's locale sort does: by letter before case, in every
# language's letters, so a grid orders the rows it holds as the list did.
_TEXT_ORDER = "und-x-icu"

# What a pattern says a character is itself by, and a pattern in which each of them has
# a character after it: the database refuses one that ends in the middle of that.
_ESCAPE = "\\"
_PATTERN = re.compile(r"(?:[^\\]|\\.)*", re.DOTALL)


class RowPageRepo(BaseRepo):
    """Pages of a list's rows. The list is a query that selects each field of its row
    schema under the field's name. A page follows the row its cursor names, so rows
    added or removed in between neither repeat nor skip the ones that stay."""

    class Refused(Refused):
        """The request names a field the list lacks, or a value or cursor that does not
        fit it. A refusal of the API's, so a list's operation need not catch it."""

    async def page(
        self,
        rows: RowSelect,
        schema: type[BaseModel],
        request: RowPageRequest,
        key: str = "id",
    ) -> tuple[Sequence[Row[Any]], str | None]:
        """The page of the rows the request asks for, and the cursor of the page after
        it, or None after the last. Rows with the same sorted value go by their key."""
        names = {
            field.alias or name: name for name, field in schema.model_fields.items()
        }
        columns = {alias: rows.selected_columns[name] for alias, name in names.items()}

        def column(field: str) -> ColumnElement[Any]:
            if field not in columns:
                raise self.Refused(f"The list has no field {field}.")
            return columns[field]

        sorted_by = column(request.sort.field)
        key_column = rows.selected_columns[key]
        descending = request.sort.descending
        conditions = [
            (
                _comparison(column(given.field), given)
                if given.kind == "comparison"
                else or_(*(_comparison(column(c.field), c) for c in given.comparisons))
            )
            for given in request.filters
        ]
        if request.cursor is not None:
            value, last_key = _read_cursor(request.cursor, sorted_by, key_column)
            conditions.append(
                _after(sorted_by, key_column, value, last_key, descending)
            )
        ordered = _ordered(sorted_by)
        found = (
            await self.session.execute(
                rows.where(*conditions)
                .order_by(
                    (ordered.desc() if descending else ordered.asc()).nulls_last(),
                    key_column,
                )
                .limit(request.limit + 1)
            )
        ).all()
        page = found[: request.limit]
        if len(found) <= request.limit:
            return page, None
        last = page[-1]
        return page, _cursor(
            getattr(last, names[request.sort.field]), getattr(last, key)
        )


def _is_text(column: ColumnElement[Any]) -> bool:
    # A choice is kept as text or as a type of the database's own, and is neither
    # searched nor sorted as text: it sorts as the database has it.
    return isinstance(column.type, String) and not isinstance(column.type, Enum)


def _ordered(column: ColumnElement[Any]) -> ColumnElement[Any]:
    return column.collate(_TEXT_ORDER) if _is_text(column) else column


def _after(
    sorted_by: ColumnElement[Any],
    key: ColumnElement[Any],
    value: object,
    last_key: object,
    descending: bool,
) -> ColumnElement[bool]:
    """The rows after the one with this sorted value and key."""
    same_and_later = and_(
        sorted_by.is_(None) if value is None else sorted_by == value, key > last_key
    )
    if value is None:
        return same_and_later
    ordered = _ordered(sorted_by)
    return or_(
        ordered < value if descending else ordered > value,
        same_and_later,
        sorted_by.is_(None),
    )


def _comparison(
    column: ColumnElement[Any], given: RowComparisonSchema
) -> ColumnElement[bool]:
    value = given.value
    if given.operator == "in":
        if not isinstance(value, list):
            raise RowPageRepo.Refused(f"{given.field} is in a list of values.")
        return column.in_([_value(column, item) for item in value])
    if isinstance(value, list):
        raise RowPageRepo.Refused(f"{given.field} compares with one value.")
    if given.operator == "ilike":
        # A field whose type the list does not say is the list's own to answer for.
        if not isinstance(value, str) or not (
            _is_text(column) or isinstance(column.type, NullType)
        ):
            raise RowPageRepo.Refused(f"{given.field} is like a text.")
        if not _PATTERN.fullmatch(value):
            raise RowPageRepo.Refused(
                f"The pattern for {given.field} ends in a backslash with nothing "
                "after it."
            )
        return column.ilike(_value(column, value), escape=_ESCAPE)
    compared = _value(column, value)
    if given.operator == "eq":
        return column.is_(None) if compared is None else column == compared
    if compared is None:
        raise RowPageRepo.Refused(f"{given.field} compares with a value.")
    if given.operator == "gt":
        return column > compared
    if given.operator == "gte":
        return column >= compared
    if given.operator == "lt":
        return column < compared
    return column <= compared


def _value(column: ColumnElement[Any], raw: object) -> object:
    """The value as the column's type has it: the API gives times and decimals as
    text, and a choice by its value. One of another type than the field's is refused
    here, and not by the database."""
    if raw is None:
        return None
    try:
        return _fitted(column, raw)
    except (ValueError, TypeError, ArithmeticError) as error:
        raise RowPageRepo.Refused(f"{raw!r} does not fit its field.") from error


def _fitted(column: ColumnElement[Any], raw: object) -> object:
    kept = column.type
    if isinstance(kept, Enum):
        if kept.enum_class is not None:
            return kept.enum_class(raw)
        if raw not in kept.enums:
            raise ValueError(raw)
        return raw
    try:
        kind = kept.python_type
    except NotImplementedError:
        # A type that does not say what it holds is the list's own to answer for.
        return raw
    if kind is str:
        # The database keeps no text with a NUL in it.
        if not isinstance(raw, str) or "\x00" in raw:
            raise ValueError(raw)
    elif kind is bool:
        if not isinstance(raw, bool):
            raise ValueError(raw)
        # As a value of the query's, which compares as before and after too.
        return bound(raw, kept)
    elif kind in (datetime.datetime, datetime.date, datetime.time):
        if not isinstance(raw, str):
            raise ValueError(raw)
        return kind.fromisoformat(raw)
    elif kind is Decimal:
        # A yes or no is a number to Python, and none to the database.
        if isinstance(raw, bool) or not isinstance(raw, int | float | str):
            raise ValueError(raw)
        number = Decimal(str(raw))
        if not number.is_finite():
            raise ValueError(raw)
        return number
    elif kind in (int, float):
        if isinstance(raw, bool) or not isinstance(raw, int | float):
            raise ValueError(raw)
        # A whole number as large as its column holds: the database takes no other.
        bits = 15 if isinstance(kept, SmallInteger) else 31
        bits = 63 if isinstance(kept, BigInteger) else bits
        if kind is int and isinstance(raw, int) and not -(2**bits) <= raw < 2**bits:
            raise ValueError(raw)
    return raw


def _cursor(value: object, key: object) -> str:
    return base64.urlsafe_b64encode(
        json.dumps([_plain(value), _plain(key)]).encode()
    ).decode()


def _plain(value: object) -> object:
    """The value as a cursor carries it, which is how the API gives it."""
    if isinstance(value, datetime.datetime | datetime.date | datetime.time):
        return value.isoformat()
    if isinstance(value, enum.Enum):
        return value.value
    if value is None or isinstance(value, str | int | float | bool):
        return value
    return str(value)


def _read_cursor(
    cursor: str, sorted_by: ColumnElement[Any], key_column: ColumnElement[Any]
) -> tuple[object, object]:
    try:
        value, key = json.loads(base64.urlsafe_b64decode(cursor))
        if key is None:
            raise ValueError(cursor)
        return _value(sorted_by, value), _value(key_column, key)
    except (ValueError, TypeError, RowPageRepo.Refused) as error:
        raise RowPageRepo.Refused("The cursor is not one a page gave.") from error
