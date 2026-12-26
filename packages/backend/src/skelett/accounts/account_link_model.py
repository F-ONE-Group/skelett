import datetime
from typing import Any

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from skelett.database import BaseWithTimestamps, id_column


class AccountLinkModel(BaseWithTimestamps):
    """A link mailed to an address, which shows whoever follows it to be the one the
    address reaches, once and for a while. What following it does is its purpose: an
    invitation or a sign-up makes the address an account's login, password lets an
    account's owner choose a new one, and login makes the address what an account
    signs in with from then on. One kind of link, which says what it is for."""

    __tablename__ = "account_links"

    id: Mapped[str] = id_column("alnk")
    # invitation, password, sign_up or login, or a purpose of the app's own.
    purpose: Mapped[str] = mapped_column(String(40), nullable=False)
    # The address it was mailed to, as an account's login is written.
    login: Mapped[str] = mapped_column(String(320), nullable=False, index=True)
    # The account it is about, where there is one: the one whose password or login
    # it changes, and the one an invitation or a sign-up made once it was followed.
    account_id: Mapped[str | None] = mapped_column(
        ForeignKey("accounts.id"), nullable=True, index=True
    )
    # What the account it makes is called, where whoever sent it said so. Without
    # it, whoever follows the link says it.
    name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    # The roles following it gives the account, and the scope they are held in:
    # everywhere without one.
    role_ids: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    scope: Mapped[str | None] = mapped_column(String(100), nullable=True)
    # What else the app remembers until it is followed, such as the company a
    # sign-up names.
    data: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    # A hash of the token the link carries, never the token.
    token_hash: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    expires_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    # Once used, or taken back, it opens nothing again.
    used_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
