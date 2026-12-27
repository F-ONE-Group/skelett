"""The work behind the customers' routes."""

from litestar.exceptions import NotFoundException
from skelett.api import Refused, same_revision
from skelett.audit import AuditEntrySchema, AuditRepo, record
from skelett.rows import RowPageRepo, RowPageRequest

from datatypes.customer_schema import (
    CustomerDocument,
    CustomerRowPage,
    CustomerRowSchema,
)
from models import CustomerModel
from repos.customer_repo import CustomerRepo


async def list_customer_rows(request: RowPageRequest) -> CustomerRowPage:
    async with RowPageRepo.open() as pages:
        rows, next_cursor = await pages.page(
            CustomerRepo.rows(), CustomerRowSchema, request
        )
    return CustomerRowPage(
        rows=[CustomerRowSchema.model_validate(row) for row in rows],
        next_cursor=next_cursor,
    )


async def get_customer(customer_id: str) -> CustomerDocument:
    async with CustomerRepo.open() as customers:
        customer = await customers.get(customer_id)
    if customer is None:
        raise NotFoundException()
    return CustomerDocument.model_validate(customer)


async def save_customer(customer_id: str, data: CustomerDocument) -> CustomerDocument:
    """Stores the customer whole: a new one under the id the pages gave it, a stored
    one only if it was read at the revision it is at. One that was read and is gone,
    since somebody else removed it, is not made again."""
    if not CustomerRepo.is_id(customer_id):
        raise NotFoundException()
    async with CustomerRepo.open() as customers:
        customer = await customers.get(customer_id)
        same_revision(None if customer is None else customer.revision, data.revision)
        if customer is None:
            customer = CustomerModel(id=customer_id)
            customers.add(customer)
        if not data.is_active and data.credit_limit:
            raise Refused(
                "A customer that is not active has no credit.",
                {"creditLimit": "Leave empty for a customer that is not active"},
            )
        customer.name, customer.contact, customer.city = (
            data.name,
            data.contact,
            data.city,
        )
        customer.credit_limit, customer.is_active = data.credit_limit, data.is_active
        await customers.commit()
        return CustomerDocument.model_validate(customer)


async def remove_customer(customer_id: str) -> None:
    async with CustomerRepo.open() as customers:
        customer = await customers.get(customer_id)
        if customer is None:
            raise NotFoundException()
        await customers.delete(customer)
        await customers.commit()


async def send_statement(customer_id: str) -> None:
    """Stands in for what changes no row and is recorded all the same."""
    async with CustomerRepo.open() as customers:
        customer = await customers.get(customer_id)
        if customer is None:
            raise NotFoundException()
        if customer.contact is None:
            raise Refused("There is nobody to send it to: the customer has no contact.")
        await record(
            customers.session,
            "customer.statement_sent",
            record_id=customer.id,
            details={"to": customer.contact},
        )
        await customers.commit()


async def get_customer_history(customer_id: str) -> list[AuditEntrySchema]:
    async with AuditRepo.open() as trail:
        return [
            AuditEntrySchema.model_validate(entry)
            for entry in await trail.history("customer", customer_id)
        ]
