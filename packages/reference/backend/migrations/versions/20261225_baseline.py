"""The app's first tables: its customers, and skelett's own beside them, as
`alembic revision --autogenerate` drew them up from the models.

Revision ID: 0648e02fb2d9
Revises:
Create Date: 2026-12-25 17:52:23.370335
"""

import sqlalchemy as sa
from alembic import op
from skelett.audit import protection
from sqlalchemy.dialects import postgresql

revision: str = "0648e02fb2d9"
down_revision: str | None = None
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "accounts",
        sa.Column("id", sa.String(length=15), nullable=False),
        sa.Column("login", sa.String(length=320), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("password_hash", sa.String(length=200), nullable=True),
        sa.Column("password_changed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("locked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_sign_in_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_accounts")),
        sa.UniqueConstraint("login", name=op.f("uq_accounts_login")),
    )
    op.create_table(
        "audit_trail",
        sa.Column("id", sa.String(length=15), nullable=False),
        sa.Column(
            "position", sa.BigInteger(), sa.Identity(always=True), nullable=False
        ),
        sa.Column("occurred_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("event", sa.String(length=160), nullable=False),
        sa.Column("record_kind", sa.String(length=100), nullable=False),
        sa.Column("record_id", sa.String(length=100), nullable=True),
        sa.Column("record_label", sa.String(length=255), nullable=True),
        sa.Column("root_kind", sa.String(length=100), nullable=False),
        sa.Column("root_id", sa.String(length=100), nullable=True),
        sa.Column("scope", sa.String(length=100), nullable=True),
        sa.Column("actor_kind", sa.String(length=20), nullable=False),
        sa.Column("actor_id", sa.String(length=100), nullable=True),
        sa.Column("actor_label", sa.String(length=255), nullable=True),
        sa.Column("changes", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("details", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_audit_trail")),
        sa.UniqueConstraint("position", name=op.f("uq_audit_trail_position")),
    )
    op.create_index(
        "ix_audit_trail_occurred", "audit_trail", ["occurred_at"], unique=False
    )
    op.create_index(
        "ix_audit_trail_record",
        "audit_trail",
        ["record_kind", "record_id"],
        unique=False,
    )
    op.create_index(
        "ix_audit_trail_root",
        "audit_trail",
        ["root_kind", "root_id", "occurred_at"],
        unique=False,
    )
    op.create_table(
        "customers",
        sa.Column("id", sa.String(length=15), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("contact", sa.String(length=200), nullable=True),
        sa.Column("city", sa.String(length=200), nullable=True),
        sa.Column("credit_limit", sa.Numeric(precision=12, scale=2), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_customers")),
        sa.UniqueConstraint("name", name=op.f("uq_customers_name")),
    )
    op.create_table(
        "roles",
        sa.Column("id", sa.String(length=15), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("description", sa.String(length=500), nullable=True),
        sa.Column(
            "permissions", postgresql.JSONB(astext_type=sa.Text()), nullable=False
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_roles")),
        sa.UniqueConstraint("name", name=op.f("uq_roles_name")),
    )
    op.create_table(
        "api_keys",
        sa.Column("id", sa.String(length=15), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("prefix", sa.String(length=40), nullable=False),
        sa.Column("secret_hash", sa.String(length=64), nullable=False),
        sa.Column(
            "permissions", postgresql.JSONB(astext_type=sa.Text()), nullable=False
        ),
        sa.Column("scope", sa.String(length=100), nullable=True),
        sa.Column("issued_by", sa.String(length=15), nullable=True),
        sa.Column("last_used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["issued_by"], ["accounts.id"], name=op.f("fk_api_keys_issued_by_accounts")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_api_keys")),
        sa.UniqueConstraint("prefix", name=op.f("uq_api_keys_prefix")),
    )
    op.create_table(
        "grants",
        sa.Column("id", sa.String(length=15), nullable=False),
        sa.Column("account_id", sa.String(length=15), nullable=False),
        sa.Column("role_id", sa.String(length=15), nullable=False),
        sa.Column("scope", sa.String(length=100), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["account_id"], ["accounts.id"], name=op.f("fk_grants_account_id_accounts")
        ),
        sa.ForeignKeyConstraint(
            ["role_id"], ["roles.id"], name=op.f("fk_grants_role_id_roles")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_grants")),
    )
    op.create_index(
        op.f("ix_grants_account_id"), "grants", ["account_id"], unique=False
    )
    op.create_index(
        "uq_grants_account_role_scope",
        "grants",
        ["account_id", "role_id", "scope"],
        unique=True,
        postgresql_nulls_not_distinct=True,
    )
    op.create_table(
        "grid_views",
        sa.Column("id", sa.String(length=15), nullable=False),
        sa.Column("account_id", sa.String(length=15), nullable=False),
        sa.Column("grid", sa.String(length=40), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("is_default", sa.Boolean(), nullable=False),
        sa.Column("config", postgresql.JSONB(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["account_id"],
            ["accounts.id"],
            name=op.f("fk_grid_views_account_id_accounts"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_grid_views")),
    )
    op.create_index(
        op.f("ix_grid_views_account_id"), "grid_views", ["account_id"], unique=False
    )
    op.create_index(
        "uq_grid_views_account_grid_name",
        "grid_views",
        ["account_id", "grid", "name"],
        unique=True,
    )
    op.create_table(
        "sessions",
        sa.Column("id", sa.String(length=15), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("account_id", sa.String(length=15), nullable=False),
        sa.Column("method", sa.String(length=20), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["account_id"],
            ["accounts.id"],
            name=op.f("fk_sessions_account_id_accounts"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_sessions")),
        sa.UniqueConstraint("token_hash", name=op.f("uq_sessions_token_hash")),
    )
    op.create_index(
        op.f("ix_sessions_account_id"), "sessions", ["account_id"], unique=False
    )
    # ### end Alembic commands ###
    # Alembic draws up no triggers: the audit trail is written once.
    for statement in protection():
        op.execute(statement)


def downgrade() -> None:
    op.drop_index(op.f("ix_sessions_account_id"), table_name="sessions")
    op.drop_table("sessions")
    op.drop_index("uq_grid_views_account_grid_name", table_name="grid_views")
    op.drop_index(op.f("ix_grid_views_account_id"), table_name="grid_views")
    op.drop_table("grid_views")
    op.drop_index(
        "uq_grants_account_role_scope",
        table_name="grants",
        postgresql_nulls_not_distinct=True,
    )
    op.drop_index(op.f("ix_grants_account_id"), table_name="grants")
    op.drop_table("grants")
    op.drop_table("api_keys")
    op.drop_table("roles")
    op.drop_table("customers")
    op.drop_index("ix_audit_trail_root", table_name="audit_trail")
    op.drop_index("ix_audit_trail_record", table_name="audit_trail")
    op.drop_index("ix_audit_trail_occurred", table_name="audit_trail")
    op.drop_table("audit_trail")
    op.drop_table("accounts")
    # ### end Alembic commands ###
