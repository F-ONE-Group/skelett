"""What alembic runs for each of its commands."""

from skelett.database import run_migrations

import models
from database.engine import engine

run_migrations(models.metadata, engine)
