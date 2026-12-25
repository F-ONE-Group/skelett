import datetime
import os
from decimal import Decimal

from advanced_alchemy.extensions.litestar import (
    AsyncSessionConfig,
    SQLAlchemyAsyncConfig,
    SQLAlchemyPlugin,
)
from litestar import Litestar, get, post, put
from litestar.exceptions import NotFoundException
from litestar.plugins.pydantic import PydanticPlugin
from pydantic import Field
from sqlalchemy import select

from skelett.api import (
    ApiSchema,
    Refused,
    log_unexpected_error,
    refusal_handlers,
    same_revision,
)
from skelett.database import BaseRepo, connect
from skelett.rows import RowPageRepo, RowPageRequest

from .models import ItemModel, metadata

engine = connect(
    os.environ.get(
        "TEST_DATABASE_URL",
        "postgresql+asyncpg://skelett:skelett@localhost:5436/skelett_test",
    ),
    pooled=False,
)


class ItemDocument(ApiSchema):
    id: str
    revision: int = 1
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


@post("/items/rows", status_code=200)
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


@get("/items/{item_id:str}")
async def get_item(item_id: str) -> ItemDocument:
    async with BaseRepo.open() as repo:
        item = await repo.session.get(ItemModel, item_id)
    if item is None:
        raise NotFoundException()
    return ItemDocument.model_validate(item)


@put("/items/{item_id:str}")
async def save_item(item_id: str, data: ItemDocument) -> ItemDocument:
    if data.name == "Forbidden":
        raise Refused("Not as it is.", {"name": "Taken by the house"})
    async with BaseRepo.open() as repo:
        item = await repo.session.get(ItemModel, item_id)
        if item is None:
            item = ItemModel(id=item_id)
            repo.add(item)
        else:
            same_revision(item.revision, data.revision)
        item.name, item.note = data.name, data.note
        item.price, item.due_on = data.price, data.due_on
        await repo.commit()
        return ItemDocument.model_validate(item)


async def _make_tables() -> None:
    # The example has no migrations: its tables are made as its models say.
    async with engine.begin() as connection:
        await connection.run_sync(metadata.create_all)


app = Litestar(
    route_handlers=[list_item_rows, get_item, save_item],
    on_startup=[_make_tables],
    after_exception=[log_unexpected_error],
    plugins=[
        SQLAlchemyPlugin(
            config=SQLAlchemyAsyncConfig(
                engine_instance=engine,
                metadata=metadata,
                session_config=AsyncSessionConfig(expire_on_commit=False),
                create_all=False,
            )
        ),
        PydanticPlugin(prefer_alias=True),
    ],
    exception_handlers=refusal_handlers,
)
