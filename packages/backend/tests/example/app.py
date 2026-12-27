import datetime
import os
from decimal import Decimal

from litestar import get, post, put
from litestar.exceptions import NotFoundException
from pydantic import Field
from sqlalchemy import select

from skelett.access import (
    PUBLIC,
    SIGNED_IN,
    Access,
    AccessRepo,
    AccountModel,
    Permission,
    SignedInRequest,
    requires,
)
from skelett.accounts import (
    AccountLink,
    AccountLinkModel,
    AccountPermission,
    Accounts,
    LoginChanged,
)
from skelett.api import ApiSchema, Refused, same_revision
from skelett.app import create_app
from skelett.audit import AuditEntrySchema, AuditRepo, record, watch, watch_access
from skelett.database import BaseRepo, connect, is_id
from skelett.rows import RowPageRepo, RowPageRequest

from .models import ItemModel, metadata

engine = connect(
    os.environ.get(
        "TEST_DATABASE_URL",
        "postgresql+asyncpg://skelett:skelett@localhost:5436/skelett_test",
    ),
    pooled=False,
)


class ItemPermission(Permission):
    READ = "item.read"
    WRITE = "item.write"


class ShelfPermission(Permission):
    READ = "shelf.read"


# A request is about the shelf its query names, where it names one.
access = Access(
    [ItemPermission, ShelfPermission, AccountPermission],
    cookie="example_session",
    cookie_path="/",
    scope=lambda connection: connection.query_params.get("shelf"),
)


# What was mailed, kept where the tests read it.
mailed: list[AccountLink] = []


async def _mail(link: AccountLink) -> None:
    mailed.append(link)


# The addresses that were told their account signs in with another one now.
told: list[LoginChanged] = []


async def _tell(changed: LoginChanged) -> None:
    told.append(changed)


async def _followed(
    repo: AccessRepo, link: AccountLinkModel, account: AccountModel
) -> None:
    """Whoever signs up for a shelf, which the link remembers, reads that shelf."""
    shelf = (link.data or {}).get("shelf")
    if link.purpose == "sign_up" and shelf:
        service = access.service(repo)
        reader = await service.keep_role("Shelf reader", [ShelfPermission.READ])
        await service.grant(account.id, reader.id, shelf)


accounts = Accounts(
    access, send=_mail, sign_up=True, followed=_followed, login_changed=_tell
)

watch(ItemModel, "item", label="name")
watch_access()
# Who asked for which link, and that it was followed.
watch(
    AccountLinkModel,
    "account_link",
    label="login",
    parent=("account", "account_id"),
    left_out={"token_hash"},
)


class ItemDocument(ApiSchema):
    id: str
    # As it was read; None from a page that read none, as a new item's did.
    revision: int | None = None
    name: str = Field(min_length=1, max_length=200)
    note: str | None = Field(default=None, max_length=200)
    price: Decimal | None = None
    due_on: datetime.date | None = None


class ItemRowSchema(ApiSchema):
    id: str
    name: str
    note: str | None
    price: Decimal | None
    due_on: datetime.date | None


class ItemRowPage(ApiSchema):
    rows: list[ItemRowSchema]
    next_cursor: str | None


@post("/items/rows", status_code=200, opt=requires(ItemPermission.READ))
async def list_item_rows(data: RowPageRequest) -> ItemRowPage:
    rows = select(
        ItemModel.id, ItemModel.name, ItemModel.note, ItemModel.price, ItemModel.due_on
    )
    async with RowPageRepo.open() as pages:
        found, next_cursor = await pages.page(rows, ItemRowSchema, data)
    return ItemRowPage(
        rows=[ItemRowSchema.model_validate(row) for row in found],
        next_cursor=next_cursor,
    )


@get("/items/{item_id:str}", opt=requires(ItemPermission.READ))
async def get_item(item_id: str) -> ItemDocument:
    async with BaseRepo.open() as repo:
        item = await repo.session.get(ItemModel, item_id)
    if item is None:
        raise NotFoundException()
    return ItemDocument.model_validate(item)


@put("/items/{item_id:str}", opt=requires(ItemPermission.WRITE))
async def save_item(item_id: str, data: ItemDocument) -> ItemDocument:
    if not is_id(ItemModel, item_id):
        raise NotFoundException()
    if data.name == "Forbidden":
        raise Refused("Not as it is.", {"name": "Taken by the house"})
    async with BaseRepo.open() as repo:
        item = await repo.session.get(ItemModel, item_id)
        same_revision(None if item is None else item.revision, data.revision)
        if item is None:
            item = ItemModel(id=item_id)
            repo.add(item)
        item.name, item.note = data.name, data.note
        item.price, item.due_on = data.price, data.due_on
        await repo.commit()
        return ItemDocument.model_validate(item)


@get("/items/{item_id:str}/history", opt=requires(ItemPermission.READ))
async def get_item_history(item_id: str) -> list[AuditEntrySchema]:
    async with AuditRepo.open() as trail:
        return [
            AuditEntrySchema.model_validate(entry)
            for entry in await trail.history("item", item_id)
        ]


@post("/items/{item_id:str}/print", status_code=204, opt=requires(ItemPermission.READ))
async def print_item(item_id: str) -> None:
    """Changes no row, and is recorded all the same."""
    async with BaseRepo.open() as repo:
        await record(
            repo.session, "item.printed", record_id=item_id, details={"copies": 2}
        )
        await repo.commit()


@get("/health", opt=PUBLIC)
async def health() -> dict[str, str]:
    return {"status": "ok"}


@get("/whoami", opt=SIGNED_IN)
async def who_am_i(request: SignedInRequest) -> dict[str, str | None]:
    return {"name": request.user.name, "key": request.user.api_key_id}


@get("/shelves", opt=requires(ShelfPermission.READ, anywhere=True))
async def list_shelves(request: SignedInRequest) -> list[str]:
    """The shelves the caller may read: all three, or the ones they hold it in."""
    scopes = request.user.scopes(ShelfPermission.READ)
    return [shelf for shelf in ["a", "b", "c"] if scopes is None or shelf in scopes]


async def _make_tables() -> None:
    # The example has no migrations: its tables are made as its models say.
    async with engine.begin() as connection:
        await connection.run_sync(metadata.create_all)


app = create_app(
    routes=[
        accounts.controller,
        accounts.link_controller,
        list_item_rows,
        get_item,
        save_item,
        get_item_history,
        print_item,
        health,
        who_am_i,
        list_shelves,
    ],
    access=access,
    engine=engine,
    metadata=metadata,
    path="/",
    on_startup=[_make_tables],
)
