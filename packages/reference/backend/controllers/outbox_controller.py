from litestar import Controller, get
from skelett.access import PUBLIC

from operations.mail_operations import outbox


class OutboxController(Controller):
    """What the app would have mailed, for a developer's machine and the browser test
    alone: the app has the route only where it was started with its seed."""

    path = "/outbox"
    opt = PUBLIC

    @get()
    async def list_mails(self) -> list[dict[str, str]]:
        return list(outbox)
