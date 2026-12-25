import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from skelett.access.account_model import AccountModel
from skelett.database import BaseWithTimestamps, id_column


class SessionModel(BaseWithTimestamps):
    """An account's sign-in to the pages. The browser holds the session's token in a
    cookie; what is kept is a hash of it. Signing out deletes the session."""

    __tablename__ = "sessions"

    id: Mapped[str] = id_column("sess")
    token_hash: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    account_id: Mapped[str] = mapped_column(
        ForeignKey("accounts.id"), nullable=False, index=True
    )
    # How they proved who they are: "password", or the name of another sign-in method.
    method: Mapped[str] = mapped_column(String(20), nullable=False)
    expires_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )

    account: Mapped[AccountModel] = relationship(lazy="joined")
