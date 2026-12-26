from sqlalchemy import ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column

from skelett.database import BaseWithTimestamps, PydanticJSONB, id_column
from skelett.grid_views.grid_view_schema import GridViewConfigSchema


class GridViewModel(BaseWithTimestamps):
    """A named view of a list screen's grid, such as "Open orders": its sort, search,
    filters and columns. A view is its maker's own."""

    __tablename__ = "grid_views"
    __table_args__ = (
        Index(
            "uq_grid_views_account_grid_name", "account_id", "grid", "name", unique=True
        ),
    )

    id: Mapped[str] = id_column("grdv")
    # Whose it is.
    account_id: Mapped[str] = mapped_column(
        ForeignKey("accounts.id"), nullable=False, index=True
    )
    # The list it belongs to, by the name the app gives its grid, such as "orders".
    grid: Mapped[str] = mapped_column(String(40), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    # The view the grid opens with; at most one per grid and person, kept so as a view
    # is saved.
    is_default: Mapped[bool] = mapped_column(nullable=False, default=False)
    config: Mapped[GridViewConfigSchema] = mapped_column(
        PydanticJSONB(GridViewConfigSchema), nullable=False
    )
