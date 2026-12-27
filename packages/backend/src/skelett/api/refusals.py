"""How the API refuses a request: one shape, whatever refused it, which skelett's
forms and actions read.

    {"status_code": 400, "detail": "…", "code": "…", "extra": [{"path": […], "message": "…"}]}

detail says it to a person. extra has an issue for each thing wrong where the API can
say where, by its path into the request's body as the pages name it, so a form shows
it on its field. A code is there where the pages do more than show the words: `stale`
for a record somebody else saved since it was opened, and on what a schema refuses,
which the pages word in their language (wording.py), with the number its words name as
the issue's count."""

import logging
from collections.abc import Sequence
from typing import Any, cast

from litestar import Request, Response
from litestar.exceptions import ClientException, HTTPException, ValidationException
from litestar.status_codes import (
    HTTP_400_BAD_REQUEST,
    HTTP_409_CONFLICT,
    HTTP_500_INTERNAL_SERVER_ERROR,
)
from litestar.types import Scope
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm.exc import StaleDataError

from skelett.api.wording import REFUSED, for_a_person

log = logging.getLogger(__name__)

# What a page is told of a record that changed under it.
_STALE = "Somebody else has saved this since it was opened."

_Request = Request[Any, Any, Any]
_Refusal = Response[dict[str, Any]]


class Refused(ClientException):
    """A request the app refuses, in words for the person who made it. issues says
    what is wrong where, by the field's name on the wire: {"validFrom": "Starts before
    the one in force"}. A field inside a list or another field is named by its path,
    ("items", 0, "weightKg")."""

    def __init__(
        self,
        detail: str,
        issues: dict[str | tuple[str | int, ...], str] | None = None,
        *,
        status_code: int = HTTP_400_BAD_REQUEST,
        code: str | None = None,
        headers: dict[str, str] | None = None,
    ) -> None:
        super().__init__(
            detail,
            status_code=status_code,
            headers=headers,
            extra=[
                {
                    "path": [field] if isinstance(field, str) else list(field),
                    "message": message,
                }
                for field, message in (issues or {}).items()
            ],
        )
        self.code = code


class StaleRecord(Refused):
    """The record was saved by somebody else since the request's sender read it: 409,
    with the code `stale`. Nothing of the request is stored."""

    def __init__(self) -> None:
        super().__init__(_STALE, status_code=HTTP_409_CONFLICT, code="stale")


def same_revision(stored: int | None, given: int | None) -> None:
    """Refuses a save of a record that was read at another revision than it is at now.
    A record's document carries its revision (RevisionMixin), the pages send it back
    with what they save, and the operation that stores it asks here first.

    None is what is not there: stored where no record is stored under the id, given
    where the pages read none, as a new record's page did. So a save of a record that
    somebody else removed since it was read is refused, and does not make it again,
    and so is a new record's save that finds one stored."""
    if stored != given:
        raise StaleRecord()


def _answer(status_code: int, detail: str, **more: Any) -> _Refusal:
    return Response(
        {"status_code": status_code, "detail": detail, **more},
        status_code=status_code,
    )


def _refused(_: _Request, error: Refused) -> _Refusal:
    more: dict[str, Any] = {} if error.code is None else {"code": error.code}
    if error.extra:
        more["extra"] = error.extra
    answer = _answer(error.status_code, error.detail, **more)
    answer.headers.update(error.headers or {})
    return answer


def _stale(_: _Request, __: StaleDataError) -> _Refusal:
    # Another save overtook this one between its read and its write.
    return _answer(HTTP_409_CONFLICT, _STALE, code="stale")


def _conflict(_: _Request, __: IntegrityError) -> _Refusal:
    return _answer(HTTP_409_CONFLICT, "Conflicts with stored data")


# What a request can run into in what others stored, by Postgres' codes: a duplicate
# key, a missing reference or a row still referenced elsewhere, and an exclusion.
_CONFLICTS = {"23505", "23503", "23P01"}


def _is_the_caller_s(error: IntegrityError) -> bool:
    """Whether the database refused what the request brought. Anything else it holds
    against a row, such as a value the operation left out, is the app's own fault."""
    return getattr(error.orig, "sqlstate", None) in _CONFLICTS


def _invalid(request: _Request, error: ValidationException) -> _Refusal:
    # Litestar says where in the body as a dotted key, "details.items.0.mrn"; as a path,
    # like the operations' own issues, a form shows each on its field.
    extra: Sequence[Any] = error.extra if isinstance(error.extra, list) else []
    # A person reads neither a request's method nor Pydantic's words.
    data = request.route_handler.parsed_fn_signature.parameters.get("data")
    model = data.annotation if data else None
    issues = [for_a_person(model, _issue(item)) for item in extra]
    if error.detail.startswith("Validation failed for "):
        return _answer(HTTP_400_BAD_REQUEST, REFUSED, code="refused", extra=issues)
    return _answer(HTTP_400_BAD_REQUEST, error.detail, extra=issues)


def _issue(item: Any) -> dict[str, Any]:
    """The issue with its path into the body; empty for the request as a whole."""
    found = cast("dict[str, Any]", item) if isinstance(item, dict) else {}
    # An operation's own issue gives its path as such.
    if isinstance(found.get("path"), list):
        return {"path": found["path"], "message": str(found.get("message", ""))}
    # Parameters' issues name their source, such as "query"; the body's name none.
    key = found.get("key") if found.get("source", "body") == "body" else None
    path = [int(part) if part.isdigit() else part for part in str(key or "").split(".")]
    return {"path": path if key else [], "message": str(found.get("message", ""))}


# What an app gives Litestar as its exception_handlers, beside any of its own. An app
# that words a refusal differently, such as in the page's language, replaces that one.
refusal_handlers: dict[int | type[Exception], Any] = {
    Refused: _refused,
    StaleDataError: _stale,
    IntegrityError: _conflict,
    ValidationException: _invalid,
}


async def log_unexpected_error(error: Exception, scope: Scope) -> None:
    """An error the app has no answer for is a fault of its own, and is logged as an
    error. A request it refuses is the caller's, and is not. For Litestar's
    after_exception."""
    if isinstance(error, StaleDataError):
        return
    if isinstance(error, IntegrityError) and _is_the_caller_s(error):
        return
    if (
        isinstance(error, HTTPException)
        and error.status_code < HTTP_500_INTERNAL_SERVER_ERROR
    ):
        return
    # The handler, not the path: a path names one record, the handler a kind of failure.
    log.error(
        "Unexpected error in %s", scope["route_handler"].handler_name, exc_info=error
    )
