"""Pydantic's words for what a value breaks, as a person reads them: "Field required"
is "Required", on the field as the pages name it. Each comes with a code, and with the
number its words name, so the pages say it in their own language."""

import re
from types import UnionType
from typing import Annotated, Any, Union, get_args, get_origin

from pydantic import BaseModel
from pydantic.fields import FieldInfo

# What the pages are told of a request whose entries were refused, each on its field.
REFUSED = "What was entered is not accepted as it is."

# Pydantic's words for what a value breaks, and a person's for the same, by its numbers:
# the code a page words it by in its language, and the words in English. A number the
# words name is the match's group, as the issue's `count`.
_WORDINGS: list[tuple[re.Pattern[str], str, str]] = [
    (
        re.compile(r"Field required|String should have at least 1 character"),
        "required",
        "Required",
    ),
    (
        re.compile(r"String should have at least (\d+) characters"),
        "at_least_characters",
        "At least {count} characters",
    ),
    (
        re.compile(r"String should have at most (\d+) characters?"),
        "at_most_characters",
        "At most {count} characters",
    ),
    (re.compile(r"List should have at least 1 item.*"), "add_one", "Add at least one"),
    (
        re.compile(r"List should have at least (\d+) items.*"),
        "add_at_least",
        "Add at least {count}",
    ),
    (
        re.compile(r"List should have at most (\d+) items?.*"),
        "at_most",
        "At most {count}",
    ),
    (
        re.compile(r"Input should be greater than or equal to (\S+)"),
        "at_least",
        "At least {count}",
    ),
    (
        re.compile(r"Input should be greater than (\S+)"),
        "more_than",
        "More than {count}",
    ),
    (
        re.compile(r"Input should be less than or equal to (\S+)"),
        "at_most",
        "At most {count}",
    ),
    (re.compile(r"Input should be less than (\S+)"), "less_than", "Less than {count}"),
    (
        re.compile(r"Input should be a valid integer.*"),
        "whole_number",
        "A whole number",
    ),
    (
        re.compile(r"Input should be a (?:valid number|valid decimal|finite number).*"),
        "number",
        "A number",
    ),
    (
        re.compile(r"Decimal input should have no more than (\d+) decimal places?"),
        "decimal_places",
        "At most {count} decimal places",
    ),
    (
        re.compile(r"Decimal input should have no more than (\d+) digits?.*"),
        "digits",
        "At most {count} digits",
    ),
    (re.compile(r"Input should be a valid boolean.*"), "yes_or_no", "Yes or no"),
    (re.compile(r"Input should be a valid date.*"), "date", "A date"),
    (
        re.compile(
            r"Input should be a valid datetime.*|Input should have timezone info"
        ),
        "date_time",
        "A date and time",
    ),
    (
        re.compile(
            r"Input should be (?:'[^']*'(?:, | or ))+'[^']*'|Input should be '[^']*'"
        ),
        "choice",
        "One of the choices offered",
    ),
]
# Words of a validator of the payload's own, such as an EORI's form, which say it as such.
_SAID = re.compile(r"(?:Value error|Assertion failed), (.+)")

# The start of what Pydantic or msgspec says of a value whose wording above does not say it.
_UNWORDED = re.compile(
    r"(Input should|String should|Value should|Expected `|Object has|Invalid)"
)


def for_a_person(model: Any, issue: dict[str, Any]) -> dict[str, Any]:
    """The issue at its field's name on the wire, as the form names the field, such as
    organizationName for an operation's organization_name, in a person's words: with
    the code and the number a page words it by in its language, where it has one."""
    path, said = _located(model, issue["path"])
    message: str = issue["message"]
    for pattern, code, words in _WORDINGS:
        if match := pattern.fullmatch(message):
            count = match.groups()[0] if match.groups() else None
            worded = {"path": path, "message": words.format(count=count), "code": code}
            return worded if count is None else {**worded, "count": count}
    if match := _SAID.fullmatch(message):
        return {"path": path, "message": match[1]}
    if message.startswith("String should match pattern") or _UNWORDED.match(message):
        if said:
            return {"path": path, "message": said.rstrip(".")}
        return {
            "path": path,
            "message": "Not accepted as entered",
            "code": "not_accepted",
        }
    # An operation's own words are a person's already.
    return {"path": path, "message": message}


def _located(model: Any, path: list[Any]) -> tuple[list[Any], str | None]:
    """The path with each field by its name on the wire, and what the field it leads to
    says it takes, if it says; as far as the model has them, and as given beyond."""
    field: FieldInfo | None = None
    at: Any = model
    wire: list[Any] = []
    for index, part in enumerate(path):
        at = _bare(at)
        if isinstance(part, int):
            wire.append(part)
            at = next(iter(get_args(at)), None)
            continue
        found = (
            next(
                (
                    (name, info)
                    for name, info in at.model_fields.items()
                    if part in (name, info.alias, info.serialization_alias)
                ),
                None,
            )
            if isinstance(at, type) and issubclass(at, BaseModel)
            else None
        )
        if found is None:
            return [*wire, *path[index:]], None
        name, field = found
        wire.append(field.alias or name)
        at = field.annotation
    if field is None:
        return wire, None
    # A description inside an optional type, as `_Country | None`, stays on that type.
    return wire, field.description or next(
        (
            info.description
            for info in _metadata(field.annotation)
            if isinstance(info, FieldInfo) and info.description
        ),
        None,
    )


def _metadata(annotation: Any) -> list[Any]:
    """The Annotated metadata of the type and of the types it is made of."""
    found: list[Any] = []
    if get_origin(annotation) is Annotated:
        found += list(annotation.__metadata__)
    for arg in get_args(annotation):
        found += _metadata(arg)
    return found


def _bare(annotation: Any) -> Any:
    """The type without its None and its Annotated metadata."""
    while True:
        if get_origin(annotation) is Annotated:
            annotation = get_args(annotation)[0]
        elif get_origin(annotation) in (Union, UnionType):
            kept = [arg for arg in get_args(annotation) if arg is not type(None)]
            if len(kept) != 1:
                return annotation
            annotation = kept[0]
        else:
            return annotation
