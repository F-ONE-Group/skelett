from decimal import Decimal
from typing import Annotated

from pydantic import Field, StringConstraints
from skelett.api import ApiSchema


class CustomerDocument(ApiSchema):
    """A customer as its page reads and saves it, whole."""

    id: str
    # As it was read: a save of another revision than the stored one is refused. None
    # from a page that read none, as a new customer's did: its save makes the customer,
    # and is refused where one is stored.
    revision: int | None = None
    # Without the spaces around it, so a name of nothing else is no name.
    name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)
    ]
    contact: str | None = Field(default=None, max_length=200)
    city: str | None = Field(default=None, max_length=200)
    credit_limit: Decimal | None = Field(
        default=None, ge=0, max_digits=12, decimal_places=2
    )
    is_active: bool = True


class CustomerRowSchema(ApiSchema):
    """A customer as the list shows it."""

    id: str
    name: str
    contact: str | None
    city: str | None
    credit_limit: Decimal | None
    is_active: bool


class CustomerRowPage(ApiSchema):
    rows: list[CustomerRowSchema]
    next_cursor: str | None
