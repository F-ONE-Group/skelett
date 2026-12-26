import datetime

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from skelett.database import BaseWithTimestamps, id_column


class AccountModel(BaseWithTimestamps):
    """Somebody who signs in. What else an app knows of a person, such as their
    department or their language, is in a table of the app's that names the account.
    An account is never deleted, since what they did names them: it is locked."""

    __tablename__ = "accounts"

    id: Mapped[str] = id_column("acct")
    # What they sign in with, such as an e-mail address: trimmed and without regard
    # to case, so Ann@x.com and ann@x.com are one account.
    login: Mapped[str] = mapped_column(String(320), nullable=False, unique=True)
    # What the pages call them.
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    # A hash of their password, never the password. None for an account that has
    # none: it signs in another way, or not yet.
    password_hash: Mapped[str | None] = mapped_column(String(200), nullable=True)
    # When they last chose their password themselves. None while it is a first one
    # that somebody else set, which they change before anything else.
    password_changed_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    # Once locked, the account signs in no more and its sessions are ended.
    locked_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_sign_in_at: Mapped[datetime.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
