"""What the browser test's app starts with (app/e2e.py): two people, and a few
customers."""

from decimal import Decimal

from skelett.access import EVERYTHING, AccessRepo

from config.access import access
from models import CustomerModel

# The password of both, for a developer's machine and the browser test alone.
PASSWORD = "reference-password"

_CUSTOMERS = [
    ("cust_huberlogis", "Huber Logistik", "Anna Huber", "Vienna", "5000.00"),
    ("cust_nordfracht", "Nordfracht", "Jan Petersen", "Hamburg", "12000.00"),
    ("cust_alpentrans", "Alpentrans", None, "Innsbruck", None),
]


async def seed() -> None:
    """Makes them where there are none yet; a second start changes nothing."""
    async with AccessRepo.open() as repo:
        service = access.service(repo)
        if await repo.account_by_login("admin@example.test") is not None:
            return
        admin = await service.keep_role("Admin", [EVERYTHING], "Everything")
        viewer = await service.keep_role(
            "Viewer", ["customer.read"], "Reads the customers"
        )
        for login, name, role in [
            ("admin@example.test", "Ada Admin", admin),
            ("viewer@example.test", "Vera Viewer", viewer),
        ]:
            account = await service.add_account(login, name, PASSWORD)
            # Theirs to keep: a seeded account is not asked for a new password.
            await service.set_password(account, PASSWORD, by_its_owner=True)
            await service.grant(account.id, role.id)
        for customer_id, name, contact, city, limit in _CUSTOMERS:
            repo.add(
                CustomerModel(
                    id=customer_id,
                    name=name,
                    contact=contact,
                    city=city,
                    credit_limit=None if limit is None else Decimal(limit),
                )
            )
        await repo.commit()
