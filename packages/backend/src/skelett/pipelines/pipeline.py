"""A pipeline as an app declares it in code: stages run one after the other, each a
class with the type it is given and the type it gives."""

import ast
import hashlib
from abc import ABC, abstractmethod
from collections.abc import Iterable
from dataclasses import dataclass
from pathlib import Path
from typing import Any, ClassVar, Generic, TypeVar

from pydantic import BaseModel

In = TypeVar("In", bound=BaseModel)
Out = TypeVar("Out", bound=BaseModel)


def code_version(files: Iterable[str], *settings: str) -> str:
    """A short hash of the code in these Python files and the settings it runs with.
    It hashes the syntax trees, so formatting and comments leave it as it is, while
    any change to what the code does, docstrings and prompts included, gives a new
    one. A stage names its own file and whatever else decides what it gives."""
    digest = hashlib.sha256()
    for file in files:
        digest.update(ast.dump(ast.parse(Path(file).read_text())).encode())
    for setting in settings:
        digest.update(b"\0" + setting.encode())
    return digest.hexdigest()[:12]


class Stage(ABC, Generic[In, Out]):
    """One step of a pipeline:

        class ResolverStage(Stage[RetrievalSchema, ResolutionSchema]):
            id = "resolver"
            version = code_version([__file__])

            async def run(self, retrieval: RetrievalSchema) -> ResolutionSchema: ...

    What it is given and what it gives are schemas, so a run keeps both as they
    were, and a stage calls what it is given by its own name. Its id is the app's contract with what is stored of its runs, and is not
    renamed without a migration."""

    id: ClassVar[str]
    version: ClassVar[str]

    @abstractmethod
    async def run(self, input: In, /) -> Out: ...


@dataclass(frozen=True)
class Pipeline:
    """Stages in the order they run. Its id names it in the database, as a stage's
    names the stage."""

    id: str
    label: str
    stages: tuple[type[Stage[Any, Any]], ...]

    def __post_init__(self) -> None:
        ids = [stage.id for stage in self.stages]
        twice = sorted({stage for stage in ids if ids.count(stage) > 1})
        if twice:
            raise ValueError(f"{self.id} names a stage twice: {twice}")

    @property
    def version(self) -> str:
        """A hash of its stages' versions: a change to any stage is a new one."""
        digest = hashlib.sha256()
        for stage in self.stages:
            digest.update(f"{stage.id}:{stage.version}\0".encode())
        return digest.hexdigest()[:12]
