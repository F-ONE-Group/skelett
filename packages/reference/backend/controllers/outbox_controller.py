from litestar import Controller, get
from skelett.access import PUBLIC

from operations.mail_operations import outbox


class OutboxController(Controller):
    """What the app would have mailed, for a developer's machine and the browser test
    alone: a route of the app they start, app/e2e.py, and of no other."""

    path = "/outbox"
    opt = PUBLIC

    @get()
    async def list_mails(self) -> list[dict[str, str]]:
        return list(outbox)
