"""The randomness behind ids, tokens and salts. Everything draws it here instead of
from the machine, so a simulation can draw it from a seed and repeat a run exactly."""

import secrets
from collections.abc import Callable

from nanoid import generate


def _machine_token(size: int) -> str:
    # In nanoid's own alphabet, which a URL takes as it is: letters, digits, _ and -.
    return generate(size=size)


_token: Callable[[int], str] = _machine_token
_bytes: Callable[[int], bytes] = secrets.token_bytes


class RandomPort:
    @staticmethod
    def token(size: int) -> str:
        """A random string of that length, in the alphabet ids are written in, from the
        machine's cryptographic source."""
        return _token(size)

    @staticmethod
    def token_bytes(size: int) -> bytes:
        """That many bytes nobody can guess, such as a password's salt."""
        return _bytes(size)

    @staticmethod
    def use(
        token: Callable[[int], str] | None, token_bytes: Callable[[int], bytes] | None
    ) -> None:
        """Replaces the machine's randomness; None gives it back."""
        global _token, _bytes
        _token = token or _machine_token
        _bytes = token_bytes or secrets.token_bytes
