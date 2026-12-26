from litestar import Controller, delete, get, post, put
from skelett.access import requires
from skelett.audit import AuditEntrySchema
from skelett.rows import RowPageRequest

from datatypes.customer_schema import CustomerDocument, CustomerRowPage
from datatypes.permissions import CustomerPermission
from operations import customer_operations


class CustomerController(Controller):
    path = "/customers"
    tags = ("customers",)
    # What a route of the customers asks for, unless it says another.
    opt = requires(CustomerPermission.READ)

    @post("/rows", status_code=200)
    async def list_customer_rows(self, data: RowPageRequest) -> CustomerRowPage:
        return await customer_operations.list_customer_rows(data)

    @get("/{customer_id:str}")
    async def get_customer(self, customer_id: str) -> CustomerDocument:
        return await customer_operations.get_customer(customer_id)

    @put("/{customer_id:str}", opt=requires(CustomerPermission.WRITE))
    async def save_customer(
        self, customer_id: str, data: CustomerDocument
    ) -> CustomerDocument:
        """409 with the code stale where somebody else saved it since it was read."""
        return await customer_operations.save_customer(customer_id, data)

    @delete("/{customer_id:str}", opt=requires(CustomerPermission.REMOVE))
    async def remove_customer(self, customer_id: str) -> None:
        await customer_operations.remove_customer(customer_id)

    @post(
        "/{customer_id:str}/statement",
        status_code=204,
        opt=requires(CustomerPermission.WRITE),
    )
    async def send_statement(self, customer_id: str) -> None:
        await customer_operations.send_statement(customer_id)

    @get("/{customer_id:str}/history")
    async def get_customer_history(self, customer_id: str) -> list[AuditEntrySchema]:
        return await customer_operations.get_customer_history(customer_id)
