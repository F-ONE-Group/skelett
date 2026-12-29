"""Where what a stage was given and gave is kept: whole objects under a key, as an
S3-compatible store keeps them. The app passes its own in."""

import hashlib
from typing import Protocol

from pydantic import BaseModel


class PayloadStore(Protocol):
    async def put(self, key: str, content: bytes) -> None: ...

    async def get(self, key: str) -> bytes: ...


def payload_of(schema: BaseModel) -> bytes:
    return schema.model_dump_json().encode()


def key_of(prefix: str, content: bytes) -> str:
    """The key content is kept under: its hash, so the same content is one object
    and a key never names anything else."""
    return f"{prefix}/{hashlib.sha256(content).hexdigest()}"
