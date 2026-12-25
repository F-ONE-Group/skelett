from decimal import Decimal

from skelett.database import BaseWithTimestamps, RevisionMixin, id_column
from sqlalchemy import Numeric, String
from sqlalchemy.orm import Mapped, mapped_column


class CustomerModel(RevisionMixin, BaseWithTimestamps):
    """A customer of the house. Two people may have one open: its revision counts its
    saves, so the second to save is told."""

    __tablename__ = "customers"

    id: Mapped[str] = id_column("cust")
    name: Mapped[str] = mapped_column(String(200), nullable=False, unique=True)
    contact: Mapped[str | None] = mapped_column(String(200), nullable=True)
    city: Mapped[str | None] = mapped_column(String(200), nullable=True)
    credit_limit: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    is_active: Mapped[bool] = mapped_column(nullable=False, default=True)
