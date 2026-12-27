"""The audit trail is not emptied

The database refuses to empty the trail at once, as it refuses to change an entry: the
statements of skelett's protection are run again, which replace what the baseline made
and add what refuses a TRUNCATE.

Revision ID: 5d3b8a1f6c27
Revises: ecb202d879f1
Create Date: 2026-12-27 14:20:11.482310
"""

from alembic import op
from skelett.audit import protection

revision: str = "5d3b8a1f6c27"
down_revision: str | None = "ecb202d879f1"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    for statement in protection():
        op.execute(statement)


def downgrade() -> None:
    # What the triggers run stays as it is: it refuses a changed entry as before.
    op.execute("DROP TRIGGER IF EXISTS audit_trail_not_emptied ON audit_trail")
