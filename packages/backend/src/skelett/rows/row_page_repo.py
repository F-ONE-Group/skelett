import base64
import datetime
import json
from collections.abc import Sequence
from decimal import Decimal
from typing import Any, TypeAlias

from pydantic import BaseModel
from sqlalchemy import ColumnElement, Row, Select, String, and_, or_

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
            value, last_key = _read_cursor(request.cursor, sorted_by)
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


def _ordered(column: ColumnElement[Any]) -> ColumnElement[Any]:
    return column.collate(_TEXT_ORDER) if isinstance(column.type, String) else column


def _after(
    sorted_by: ColumnElement[Any],
    key: ColumnElement[Any],
    value: object,
    last_key: str,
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
        if not isinstance(value, str):
            raise RowPageRepo.Refused(f"{given.field} is like a text.")
        return column.ilike(value)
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
    text."""
    if raw is None:
        return None
    try:
        kind = column.type.python_type
        if kind is datetime.datetime:
            return datetime.datetime.fromisoformat(str(raw))
        if kind is datetime.date:
            return datetime.date.fromisoformat(str(raw))
        if kind is Decimal:
            return Decimal(str(raw))
    except (ValueError, ArithmeticError) as error:
        raise RowPageRepo.Refused(f"{raw!r} does not fit its field.") from error
    return raw


def _cursor(value: object, key: str) -> str:
    plain = (
        value.isoformat()
        if isinstance(value, (datetime.datetime, datetime.date))
        else str(value)
        if isinstance(value, Decimal)
        else value
    )
    return base64.urlsafe_b64encode(json.dumps([plain, key]).encode()).decode()


def _read_cursor(cursor: str, sorted_by: ColumnElement[Any]) -> tuple[object, str]:
    try:
        value, key = json.loads(base64.urlsafe_b64decode(cursor))
    except (ValueError, TypeError) as error:
        raise RowPageRepo.Refused("The cursor is not one a page gave.") from error
    if not isinstance(key, str):
        raise RowPageRepo.Refused("The cursor is not one a page gave.")
    return _value(sorted_by, value), key
