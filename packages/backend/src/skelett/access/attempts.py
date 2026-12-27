import datetime
import ipaddress
from collections import deque
from typing import ClassVar

from skelett.ports import ClockPort

# A wrong password for an account, by what it signs in with, whether it is anyone's or
# not. A right password forgets them.
WRONG_PASSWORD_FOR_ACCOUNT = "wrong_password_for_account"
# A wrong password from an address on the internet, for any account.
WRONG_PASSWORD_FROM_ADDRESS = "wrong_password_from_address"

# How often what has run out is swept away at most.
_SWEPT_EVERY = datetime.timedelta(minutes=1)


class Attempts:
    """What one caller may try only so often, such as wrong passwords for an account
    and from an address on the internet. Each is counted of whom or what it is tried
    by, and slows that one down and nobody else. An app adds what else it limits, such
    as asking for a link, to `limits`.

    Kept in the process, which is the app's one: a restart forgets them, and a second
    process would count apart."""

    # How many of each attempt one account or address may make within how long. Past
    # it, the next waits until the oldest is that long ago.
    limits: ClassVar[dict[str, tuple[int, datetime.timedelta]]] = {
        WRONG_PASSWORD_FOR_ACCOUNT: (5, datetime.timedelta(minutes=15)),
        # More than an account's: the people of one office share an address.
        WRONG_PASSWORD_FROM_ADDRESS: (20, datetime.timedelta(minutes=15)),
    }

    class TooManyError(RuntimeError):
        """Tried too often: the next attempt waits."""

        def __init__(self, retry_after: datetime.timedelta) -> None:
            super().__init__("Too many attempts")
            self.retry_after = retry_after

    _made: ClassVar[dict[tuple[str, str], deque[datetime.datetime]]] = {}
    _swept_at: ClassVar[datetime.datetime | None] = None

    @staticmethod
    def address(host: str | None) -> str:
        """Who an address on the internet counts as: an IPv6 address as its /64, the
        least a provider gives one line, so that one caller does not count as many.
        An IPv4 address written as an IPv6 one, as an app that listens for both is
        given it, counts as the IPv4 address it is, and not as one with every other."""
        try:
            ip = ipaddress.ip_address(host or "")
        except ValueError:
            return host or ""
        if ip.version == 6:
            if ip.ipv4_mapped is not None:
                return str(ip.ipv4_mapped)
            return str(ipaddress.ip_network(f"{ip}/64", strict=False))
        return str(ip)

    @classmethod
    def check(cls, attempt: str, by: str) -> None:
        """Raises TooManyError where `by` may not try now."""
        now = ClockPort.now()
        cls._sweep(now)
        made = cls._made.get((attempt, by))
        if made is None:
            return
        limit, within = cls.limits[attempt]
        while made and made[0] <= now - within:
            made.popleft()
        if len(made) >= limit:
            raise cls.TooManyError(made[0] + within - now)

    @classmethod
    def count(cls, attempt: str, by: str) -> None:
        """Counts one attempt `by` made."""
        cls._made.setdefault((attempt, by), deque()).append(ClockPort.now())

    @classmethod
    def take(cls, attempt: str, by: str) -> None:
        """Counts one attempt where `by` may make it, and raises TooManyError where not."""
        cls.check(attempt, by)
        cls.count(attempt, by)

    @classmethod
    def give_back(cls, attempt: str, by: str) -> None:
        """Takes back one attempt counted for `by`, such as a password counted as wrong
        before it was checked, which was right."""
        made = cls._made.get((attempt, by))
        if made:
            made.pop()

    @classmethod
    def forget(cls, attempt: str, by: str) -> None:
        """Forgets what `by` tried, such as an account's wrong passwords once the right
        one came."""
        cls._made.pop((attempt, by), None)

    @classmethod
    def forget_all(cls) -> None:
        """Starts anew, as a restart does."""
        cls._made.clear()
        cls._swept_at = None

    @classmethod
    def _sweep(cls, now: datetime.datetime) -> None:
        """Drops what has run out, so that callers who went away take no memory."""
        if cls._swept_at is not None and now - cls._swept_at < _SWEPT_EVERY:
            return
        cls._swept_at = now
        for key, made in list(cls._made.items()):
            if not made or made[-1] <= now - cls.limits[key[0]][1]:
                del cls._made[key]
