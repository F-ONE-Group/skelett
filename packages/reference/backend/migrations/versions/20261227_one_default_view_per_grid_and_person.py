"""One default view per grid and person

The database keeps what saving a view kept so far: of a person's views of a grid, one
is the default at most. Where two saves at once left more, the one saved last stays
the default.

Revision ID: bf75bedb5d3a
Revises: 5d3b8a1f6c27
Create Date: 2026-12-27 14:27:52.159551
"""

import sqlalchemy as sa
from alembic import op

revision: str = "bf75bedb5d3a"
down_revision: str | None = "5d3b8a1f6c27"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.execute(
        """
        UPDATE grid_views SET is_default = false
        WHERE is_default AND id NOT IN (
            SELECT DISTINCT ON (account_id, grid) id FROM grid_views
            WHERE is_default
            ORDER BY account_id, grid, updated_at DESC, id
        )
        """
    )
    op.create_index(
        "uq_grid_views_account_grid_default",
        "grid_views",
        ["account_id", "grid"],
        unique=True,
        postgresql_where=sa.text("is_default"),
    )


def downgrade() -> None:
    op.drop_index(
        "uq_grid_views_account_grid_default",
        table_name="grid_views",
        postgresql_where=sa.text("is_default"),
    )
