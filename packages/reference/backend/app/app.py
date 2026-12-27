from pathlib import Path

from skelett.accounts import Accounts
from skelett.app import create_app
from skelett.audit import watch, watch_access

import models
from config import env
from config.access import access
from controllers.customer_controller import CustomerController
from controllers.health_controller import HealthController
from controllers.outbox_controller import OutboxController
from database.engine import engine
from operations.mail_operations import mail_account_link
from operations.seed_operations import seed

# What the audit trail records by itself.
watch(models.CustomerModel, "customer", label="name")
watch_access()

# People are invited, and choose a password by the link they are mailed. With nothing to
# mail with, whoever invites is handed the link, and passes it on.
accounts = Accounts(
    access, send=mail_account_link if env.MAILS else None, hand_over=not env.MAILS
)

app = create_app(
    routes=[
        CustomerController,
        HealthController,
        accounts.controller,
        accounts.link_controller,
        # A stand-in for a mail server, where the app is seeded for trying it out.
        *([OutboxController] if env.SEED else []),
    ],
    access=access,
    engine=engine,
    metadata=models.metadata,
    migrations=Path(__file__).resolve().parents[1] / "pyproject.toml",
    title="Reference",
    on_startup=[seed] if env.SEED else [],
)
