"""A record's id: what it is of, in four characters, and ten random ones, as
ordr_V1StGXR8_Z. An id says what it names wherever it is read, in a log, a URL or
another table."""

import re

from skelett.ports import RandomPort

DEFAULT_ID_SIZE = 10
ID_PREFIX_LEN = 4
DATABASE_ID_LENGTH = DEFAULT_ID_SIZE + ID_PREFIX_LEN + 1  # Includes the underscore

LOWERCASE_ALPHABET = "abcdefghijklmnopqrstuvwxyz"
NUMBERS = "0123456789"
ALPHANUMERIC = LOWERCASE_ALPHABET + NUMBERS

# An id's random part, in the alphabet RandomPort.token writes: the pages make theirs
# of its lower-case letters and digits.
RANDOM_PART = re.compile(rf"[A-Za-z0-9_-]{{{DEFAULT_ID_SIZE}}}")


def generate_id(prefix: str) -> str:
    if len(prefix) != ID_PREFIX_LEN:
        raise ValueError(f"Prefix must be {ID_PREFIX_LEN} characters long")
    for char in prefix:
        if char not in ALPHANUMERIC:
            raise ValueError(
                "Prefix must only contain lowercase alphanumeric characters"
            )
    return prefix + "_" + RandomPort.token(DEFAULT_ID_SIZE)
