from collections.abc import Callable, Sequence
from pathlib import Path
from typing import Any

from litestar import Litestar
from litestar.types import ControllerRouterHandler
from skelett.accounts import AccountLinkModel, Accounts
from skelett.app import create_app
from skelett.audit import watch, watch_access

import models
from config import env
from config.access import access
from controllers.customer_controller import CustomerController
from controllers.health_controller import HealthController
from database.engine import engine
from operations.mail_operations import mail_account_link

# What the audit trail records by itself.
watch(models.CustomerModel, "customer", label="name")
watch_access()
# Who asked for which link, and that it was followed.
watch(
    AccountLinkModel,
    "account_link",
    label="login",
    parent=("account", "account_id"),
    left_out={"token_hash"},
)

# People are invited, and choose a password by the link they are mailed. With nothing to
# mail with, whoever invites is handed the link, and passes it on.
accounts = Accounts(
    access, send=mail_account_link if env.MAILS else None, hand_over=not env.MAILS
)


def make_app(
    *more: ControllerRouterHandler, on_startup: Sequence[Callable[..., Any]] = ()
) -> Litestar:
    """The app, with what a start of another kind adds to it. The one below is the one
    deployed, and adds nothing: no setting of its environment gives it a route or a
    record that is for trying it out. Those are the browser test's, in app/e2e.py."""
    return create_app(
        routes=[
            CustomerController,
            HealthController,
            accounts.controller,
            accounts.link_controller,
            *more,
        ],
        access=access,
        engine=engine,
        metadata=models.metadata,
        migrations=Path(__file__).resolve().parents[1] / "pyproject.toml",
        title="Reference",
        on_startup=on_startup,
    )


app = make_app()
