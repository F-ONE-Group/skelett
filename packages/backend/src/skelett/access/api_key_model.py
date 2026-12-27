import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from skelett.database import BaseWithTimestamps, id_column


class ApiKeyModel(BaseWithTimestamps):
    """A key a system sends with its requests. The key itself is shown once, when it is
    issued; what is kept is its prefix, which finds it, and a hash of the whole, which
    proves it. It holds permissions of its own, of the app's catalog, in a scope or
    everywhere: a key reaches what it was issued for and nothing else."""

    __tablename__ = "api_keys"

    id: Mapped[str] = id_column("akey")
    # What the key is for, such as the system that sends it.
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    prefix: Mapped[str] = mapped_column(String(40), nullable=False, unique=True)
    secret_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    permissions: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    scope: Mapped[str | None] = mapped_column(String(100), nullable=True)
    # Who issued it.
    issued_by: Mapped[str | None] = mapped_column(
        ForeignKey("accounts.id"), nullable=True
    )
    last_used_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    # Refused from then on, where it has an end.
    expires_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    # Once revoked, the key is refused. It is kept, since what it did names it.
    revoked_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
