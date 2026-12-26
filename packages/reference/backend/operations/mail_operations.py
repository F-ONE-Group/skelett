"""Stands in for the mail an app sends: this one has no mail server, so it writes
what it would mail to its log, and keeps it where a developer and the browser test
read it."""

import logging
from collections import deque

from skelett.accounts import AccountLink

from config import env

log = logging.getLogger(__name__)

# What was last mailed, newest first: to whom, what for, and the link.
outbox: deque[dict[str, str]] = deque(maxlen=20)


async def mail_account_link(link: AccountLink) -> None:
    """Mails the link to the address it is for: an invitation, a new password, or a
    new address to sign in with. The page that follows it is the app's, at
    /link/<token>."""
    url = f"{env.PAGES_URL}/link/{link.token}"
    outbox.appendleft({"to": link.login, "purpose": link.purpose, "url": url})
    log.info("Mail to %s (%s): %s", link.login, link.purpose, url)
