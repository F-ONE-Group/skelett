from collections.abc import Callable, Sequence
from pathlib import Path
from typing import Any

from advanced_alchemy.extensions.litestar import (
    AsyncSessionConfig,
    SQLAlchemyAsyncConfig,
    SQLAlchemyPlugin,
)
from litestar import Litestar, Router
from litestar.openapi import OpenAPIConfig
from litestar.openapi.spec import Components, SecurityScheme
from litestar.plugins.pydantic import PydanticPlugin
from litestar.types import ControllerRouterHandler
from sqlalchemy import MetaData
from sqlalchemy.ext.asyncio import AsyncEngine

from skelett.access import Access
from skelett.api import log_unexpected_error, refusal_handlers
from skelett.database import migrate_database


def create_app(
    *,
    routes: Sequence[ControllerRouterHandler],
    access: Access,
    engine: AsyncEngine,
    metadata: MetaData,
    migrations: Path | None = None,
    path: str = "/api",
    title: str = "API",
    on_startup: Sequence[Callable[..., Any]] = (),
    **litestar: Any,
) -> Litestar:
    """The app, as skelett's parts make it:

        app = create_app(
            routes=[CustomerController, HealthController],
            access=access,
            engine=engine,
            metadata=models.metadata,
            migrations=Path(__file__).parents[1] / "pyproject.toml",
        )

    Under path are the app's routes, the session's (access.controller) and, where the
    app has taken skelett.grid_views, the saved views'. Every request passes the
    access' guard, is refused in the API's one shape, and reads and writes schemas in
    camelCase. The API's description says for each route who it is for.

    As it starts, the app stops where a route names no policy, before it touches its
    database. Then it brings the database to the newest revision of migrations, the
    app's pyproject.toml with Alembic's settings, runs what on_startup names, and
    stops where it has taken skelett.audit and the trail is not protected.

    A part counts as taken where its table is in metadata: the app's models import
    it. Anything else Litestar takes is passed on as it is; guards, plugins,
    after_exception and exception_handlers are added to skelett's. An app that wants
    another wiring makes its Litestar itself, of the same parts."""
    handlers: list[ControllerRouterHandler] = [access.controller]
    if "grid_views" in metadata.tables:
        from skelett.grid_views import GridViewController

        handlers.append(GridViewController)

    async def migrate() -> None:
        if migrations is None:
            return
        async with engine.begin() as connection:
            await migrate_database(connection, migrations)

    # What is asked of the database once it is at its newest revision.
    checks: list[Callable[..., Any]] = []
    if "audit_trail" in metadata.tables:
        from skelett.audit import check_protected

        checks.append(check_protected)

    described = OpenAPIConfig(
        title=title,
        version="1",
        use_handler_docstrings=True,
        components=Components(
            security_schemes={
                "session": SecurityScheme(
                    type="apiKey",
                    name=access.cookie,
                    security_scheme_in="cookie",
                    description="A signed-in person's session, set by POST /session.",
                ),
                "key": SecurityScheme(
                    type="http",
                    scheme="bearer",
                    description="A system's API key, which holds permissions itself.",
                ),
            }
        ),
    )
    return Litestar(
        route_handlers=[Router(path=path, route_handlers=[*handlers, *routes])],
        guards=[access.guard, *litestar.pop("guards", [])],
        on_startup=[
            access.check_routes,
            access.describe_routes,
            migrate,
            *on_startup,
            *checks,
        ],
        after_exception=[log_unexpected_error, *litestar.pop("after_exception", [])],
        plugins=[
            SQLAlchemyPlugin(
                config=SQLAlchemyAsyncConfig(
                    engine_instance=engine,
                    metadata=metadata,
                    session_config=AsyncSessionConfig(expire_on_commit=False),
                    # The schema is the migrations': nothing else makes a table.
                    create_all=False,
                )
            ),
            # The schemas are camelCase on the wire, through their aliases.
            PydanticPlugin(prefer_alias=True),
            *litestar.pop("plugins", []),
        ],
        exception_handlers={
            **refusal_handlers,
            **litestar.pop("exception_handlers", {}),
        },
        openapi_config=litestar.pop("openapi_config", described),
        **litestar,
    )
