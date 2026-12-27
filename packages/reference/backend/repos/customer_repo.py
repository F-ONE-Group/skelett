from skelett.database import BaseRepo, is_id
from skelett.rows import RowSelect
from sqlalchemy import select

from models import CustomerModel


class CustomerRepo(BaseRepo):
    async def get(self, customer_id: str) -> CustomerModel | None:
        return await self.session.get(CustomerModel, customer_id)

    @staticmethod
    def is_id(customer_id: str) -> bool:
        """Whether a customer can be stored under it: the pages make a new one's id."""
        return is_id(CustomerModel, customer_id)

    @staticmethod
    def rows() -> RowSelect:
        """The list: each field of CustomerRowSchema, under its name."""
        return select(
            CustomerModel.id,
            CustomerModel.name,
            CustomerModel.contact,
            CustomerModel.city,
            CustomerModel.credit_limit,
            CustomerModel.is_active,
        )
