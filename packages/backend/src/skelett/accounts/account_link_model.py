import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from skelett.database import BaseWithTimestamps, id_column


class AccountLinkModel(BaseWithTimestamps):
    """A link mailed to an account's owner, which lets whoever follows it choose the
    account's password, once and for a while: an invitation, a forgotten password, a
    sign-up. One kind of link, which says what it is for."""

    __tablename__ = "account_links"

    id: Mapped[str] = id_column("alnk")
    account_id: Mapped[str] = mapped_column(
        ForeignKey("accounts.id"), nullable=False, index=True
    )
    # invitation, password or sign_up: what the pages say to whoever follows it.
    purpose: Mapped[str] = mapped_column(String(20), nullable=False)
    # A hash of the token the link carries, never the token.
    token_hash: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    expires_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    # Once used, it opens nothing again.
    used_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
