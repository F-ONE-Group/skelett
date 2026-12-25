"""The app's tables, and skelett's own beside them: one metadata, which the app's
migrations are drawn up against."""

import skelett.access  # pyright: ignore[reportUnusedImport]
import skelett.accounts  # pyright: ignore[reportUnusedImport]
import skelett.audit  # pyright: ignore[reportUnusedImport]
import skelett.grid_views  # noqa: F401  # pyright: ignore[reportUnusedImport]
from skelett.database import BaseWithTimestamps

from .customer_model import CustomerModel

metadata = BaseWithTimestamps.metadata

__all__ = ["CustomerModel", "metadata"]
