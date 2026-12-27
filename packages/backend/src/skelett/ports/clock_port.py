"""The time the backend runs on. Everything asks here instead of the machine, so a
test or a simulation can run the backend on a clock of its own."""

from collections.abc import Callable
from datetime import UTC, datetime


def _machine_time() -> datetime:
    return datetime.now(UTC)


_source: Callable[[], datetime] = _machine_time


class ClockPort:
    @staticmethod
    def now() -> datetime:
        """The current moment, in UTC."""
        return _source()

    @staticmethod
    def use(source: Callable[[], datetime] | None) -> None:
        """Replaces the machine's clock; None gives it back."""
        global _source
        _source = source or _machine_time
