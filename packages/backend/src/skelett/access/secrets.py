"""Secrets as they are kept and compared: never as given, and never in a time that
tells how much of a guess was right."""

import asyncio
import hashlib
import hmac

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from skelett.ports import RandomPort

# Argon2id, with the library's recommended costs.
_hasher = PasswordHasher()
# What a password is checked against where there is no account, or no password, to
# check it with: a hash nothing matches by chance.
_NOBODY = _hasher.hash("no account has this password")


def digest(secret: str) -> str:
    """What is kept of a secret that is long and random, such as a key or a token: a
    hash that finds it again, and that it cannot be read from."""
    return hashlib.sha256(secret.encode("utf-8")).hexdigest()


def same(given: str, expected: str) -> bool:
    return hmac.compare_digest(given.encode("utf-8"), expected.encode("utf-8"))


async def password_hash(password: str) -> str:
    """What is kept of a password: an Argon2id hash, which is slow to guess at. Its
    salt is drawn at the port, as all of the app's randomness is."""
    salt = RandomPort.token_bytes(_hasher.salt_len)
    # Hashing is meant to take long, so it is kept off the event loop.
    return await asyncio.to_thread(_hasher.hash, password, salt=salt)


async def password_matches(stored: str | None, password: str) -> bool:
    """Whether the password is the one the hash is of. A hash is checked whether or not
    there is one to check, so the time does not tell which accounts exist."""

    def verify() -> bool:
        try:
            return _hasher.verify(stored or _NOBODY, password)
        except (VerificationError, InvalidHashError):
            return False

    return await asyncio.to_thread(verify) and stored is not None
