from pathlib import Path

from skelett.app import create_app
from skelett.audit import watch, watch_access

import models
from config import env
from config.access import access
from controllers.customer_controller import CustomerController
from controllers.health_controller import HealthController
from database.engine import engine
from operations.seed_operations import seed

# What the audit trail records by itself.
watch(models.CustomerModel, "customer", label="name")
watch_access()

app = create_app(
    routes=[CustomerController, HealthController],
    access=access,
    engine=engine,
    metadata=models.metadata,
    migrations=Path(__file__).resolve().parents[1] / "pyproject.toml",
    title="Reference",
    on_startup=[seed] if env.SEED else [],
)
