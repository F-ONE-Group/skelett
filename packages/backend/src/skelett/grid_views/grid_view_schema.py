"""A list screen's saved views. A view's config has the shape the DataGrid of @f-one/skelett keeps
its state in, so the grid shows and saves it as is."""

import datetime
from typing import Annotated, Literal

from pydantic import Field

from skelett.api import ApiSchema

# A view is as large as a grid makes one, and no larger: a column's id, a text a person
# types into a search or a filter, and how many of each a grid has.
_Column = Annotated[str, Field(max_length=100)]
_Typed = Annotated[str, Field(max_length=200)]
_MANY = 200


class GridSortSchema(ApiSchema):
    column: _Column
    descending: bool


class GridTextFilterSchema(ApiSchema):
    kind: Literal["text"]
    column: _Column
    operator: Literal["contains", "equals"]
    value: _Typed


class GridNumberFilterSchema(ApiSchema):
    """Values from min to max, both included; an open end is None."""

    kind: Literal["number"]
    column: _Column
    min: float | None
    max: float | None


class GridDateFilterSchema(ApiSchema):
    """Days from start to end, both included; an open end is None. A time's day is
    where the user is."""

    kind: Literal["date"]
    column: _Column
    start: datetime.date | None
    end: datetime.date | None


class GridEnumFilterSchema(ApiSchema):
    """Any of the values."""

    kind: Literal["enum"]
    column: _Column
    values: list[_Typed] = Field(max_length=_MANY)


class GridBooleanFilterSchema(ApiSchema):
    kind: Literal["boolean"]
    column: _Column
    value: bool


GridFilterSchema = Annotated[
    GridTextFilterSchema
    | GridNumberFilterSchema
    | GridDateFilterSchema
    | GridEnumFilterSchema
    | GridBooleanFilterSchema,
    Field(discriminator="kind"),
]


class GridViewConfigSchema(ApiSchema):
    """What a view shows. Columns are by id; the grid drops those it no longer has."""

    # The visible columns, in their order.
    columns: list[_Column] = Field(max_length=_MANY)
    sort: GridSortSchema | None
    search: _Typed
    # At most one per column.
    filters: list[GridFilterSchema] = Field(max_length=_MANY)


class GridViewDocument(ApiSchema):
    id: str
    # The list it belongs to, by the name the app gives its grid, such as "orders".
    grid: str = Field(min_length=1, max_length=40)
    name: str = Field(min_length=1, max_length=200)
    # The view the grid opens with; at most one per grid.
    is_default: bool
    config: GridViewConfigSchema
