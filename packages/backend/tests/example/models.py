import datetime
from decimal import Decimal

from sqlalchemy import Date, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

# Skelett's own tables are on the same base once their models are imported.
import skelett.access  # pyright: ignore[reportUnusedImport]
import skelett.accounts  # pyright: ignore[reportUnusedImport]
import skelett.audit  # pyright: ignore[reportUnusedImport]
import skelett.grid_views  # pyright: ignore[reportUnusedImport]
import skelett.pipelines  # noqa: F401  # pyright: ignore[reportUnusedImport]
from skelett.database import BaseWithTimestamps, RevisionMixin, id_column


class ItemModel(RevisionMixin, BaseWithTimestamps):
    __tablename__ = "items"

    id: Mapped[str] = id_column("item")
    name: Mapped[str] = mapped_column(String(200), nullable=False, unique=True)
    note: Mapped[str | None] = mapped_column(String(200), nullable=True)
    price: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    due_on: Mapped[datetime.date | None] = mapped_column(Date, nullable=True)


metadata = BaseWithTimestamps.metadata
