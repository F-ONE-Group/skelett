"""The app as the browser test starts it, and a developer for a first look:

    uv run litestar --app app.e2e:app run --port 8011

It starts with two people, whose password its source says, and a few customers, and
anybody reads what it would have mailed, a link to a new password among it. So it
is started on a developer's machine and in CI, and nowhere a person's data is:
what is deployed is app.app, which has none of this."""

from app.app import make_app
from controllers.outbox_controller import OutboxController
from operations.seed_operations import seed

app = make_app(OutboxController, on_startup=[seed])
