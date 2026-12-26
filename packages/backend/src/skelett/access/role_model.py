from sqlalchemy import ForeignKey, Index, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from skelett.database import BaseWithTimestamps, id_column


class RoleModel(BaseWithTimestamps):
    """A set of permissions under a name, such as Dispatcher. Roles are the app's data:
    it starts with the ones it seeds, and whoever may manage them changes them."""

    __tablename__ = "roles"

    id: Mapped[str] = id_column("role")
    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # Names of the app's permissions, or "*" alone for all of them.
    permissions: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)


class GrantModel(BaseWithTimestamps):
    """An account holds a role, in a scope or everywhere. Taking it away deletes it."""

    __tablename__ = "grants"
    __table_args__ = (
        # Once in each scope, and once everywhere: for the index, no scope is a scope.
        Index(
            "uq_grants_account_role_scope",
            "account_id",
            "role_id",
            "scope",
            unique=True,
            postgresql_nulls_not_distinct=True,
        ),
    )

    id: Mapped[str] = id_column("grnt")
    account_id: Mapped[str] = mapped_column(
        ForeignKey("accounts.id"), nullable=False, index=True
    )
    role_id: Mapped[str] = mapped_column(ForeignKey("roles.id"), nullable=False)
    # The part of the app's data the role is held in, as the app names it, such as an
    # organization's id. None for everywhere.
    scope: Mapped[str | None] = mapped_column(String(100), nullable=True)

    role: Mapped[RoleModel] = relationship(lazy="joined")
