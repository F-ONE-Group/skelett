"""A page of a list's rows, as a grid asks for it: the rows the filters keep, in the
order asked for, a page at a time. A list is filtered and sorted by the fields of its
row, named as the API names them."""

from typing import Annotated, Literal

from pydantic import Field

from skelett.api import ApiSchema


class RowComparisonSchema(ApiSchema):
    """One field against a value: `in` against a list of values, `ilike` against a
    pattern, in any case.

    In a pattern % stands for any text and _ for any one character, and a backslash
    before a character says that it is the character itself: \\%, \\_ and \\\\ are a
    per cent sign, an underscore and a backslash. Whoever sends text to be found as it
    was typed, as a grid's search does, writes those three so. A pattern is for a field
    of text, and one that ends in a backslash with nothing after it is refused.

    A value is of its field's type: text, a number, true or false, a day, a time or a
    moment as ISO 8601 text, a decimal as text or as a number, and a choice by its
    value. One that is not is refused."""

    kind: Literal["comparison"]
    field: str
    operator: Literal["eq", "in", "ilike", "gt", "gte", "lt", "lte"]
    value: str | int | float | bool | list[str] | None


class RowAnySchema(ApiSchema):
    """Any of the comparisons, as a search through several fields is."""

    kind: Literal["any"]
    comparisons: list[RowComparisonSchema]


RowFilterSchema = Annotated[
    RowComparisonSchema | RowAnySchema, Field(discriminator="kind")
]


class RowSortSchema(ApiSchema):
    """Rows without the field's value go last either way."""

    field: str
    descending: bool


class RowPageRequest(ApiSchema):
    # A row of the page passes every one of them.
    filters: list[RowFilterSchema]
    sort: RowSortSchema
    # Where the page before ended, as its response gave it. None for the first page.
    cursor: str | None = None
    limit: int = Field(default=100, ge=1, le=500)
