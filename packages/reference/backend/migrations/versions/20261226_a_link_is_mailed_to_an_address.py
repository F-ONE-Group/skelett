"""A link is mailed to an address

Revision ID: ecb202d879f1
Revises: ae5ebb44180f
Create Date: 2026-12-26 17:03:07.890708
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "ecb202d879f1"
down_revision: str | None = "ae5ebb44180f"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    # A link mailed before names no address and opens nothing after this: whoever
    # still waits for one is mailed another.
    op.execute("delete from account_links")
    op.add_column(
        "account_links", sa.Column("login", sa.String(length=320), nullable=False)
    )
    op.add_column(
        "account_links", sa.Column("name", sa.String(length=200), nullable=True)
    )
    op.add_column(
        "account_links",
        sa.Column("role_ids", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
    )
    op.add_column(
        "account_links", sa.Column("scope", sa.String(length=100), nullable=True)
    )
    op.add_column(
        "account_links",
        sa.Column("data", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
    )
    op.alter_column(
        "account_links",
        "purpose",
        existing_type=sa.VARCHAR(length=20),
        type_=sa.String(length=40),
        existing_nullable=False,
    )
    op.alter_column(
        "account_links",
        "account_id",
        existing_type=sa.VARCHAR(length=15),
        nullable=True,
    )
    op.create_index(
        op.f("ix_account_links_login"), "account_links", ["login"], unique=False
    )


def downgrade() -> None:
    op.execute("delete from account_links")
    op.drop_index(op.f("ix_account_links_login"), table_name="account_links")
    op.alter_column(
        "account_links",
        "account_id",
        existing_type=sa.VARCHAR(length=15),
        nullable=False,
    )
    op.alter_column(
        "account_links",
        "purpose",
        existing_type=sa.String(length=40),
        type_=sa.VARCHAR(length=20),
        existing_nullable=False,
    )
    op.drop_column("account_links", "data")
    op.drop_column("account_links", "scope")
    op.drop_column("account_links", "role_ids")
    op.drop_column("account_links", "name")
    op.drop_column("account_links", "login")
