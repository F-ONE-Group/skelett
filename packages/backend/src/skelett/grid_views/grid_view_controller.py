from litestar import Controller, delete, get, put
from litestar.exceptions import NotFoundException
from sqlalchemy import select, update

from skelett.access import SIGNED_IN, SignedInRequest
from skelett.database import BaseRepo, is_id
from skelett.grid_views.grid_view_model import GridViewModel
from skelett.grid_views.grid_view_schema import GridViewDocument


class GridViewController(Controller):
    """The signed-in person's saved views of the app's grids. A DataGrid's view store
    reads them for its grid and saves each under the id the pages give it."""

    path = "/grid-views"
    tags = ("grid views",)
    opt = SIGNED_IN

    @get()
    async def list_grid_views(
        self, request: SignedInRequest, grid: str
    ) -> list[GridViewDocument]:
        """The person's views of the grid, by name."""
        async with BaseRepo.open() as repo:
            views = await repo.session.scalars(
                select(GridViewModel)
                .where(
                    GridViewModel.account_id == _owner(request),
                    GridViewModel.grid == grid,
                )
                .order_by(GridViewModel.name)
            )
            return [GridViewDocument.model_validate(view) for view in views]

    @put("/{view_id:str}")
    async def save_grid_view(
        self, request: SignedInRequest, view_id: str, data: GridViewDocument
    ) -> GridViewDocument:
        """Adds the view under its id, or replaces the one stored under it. Making it
        the default makes the grid's former default an ordinary view. 404 for another
        person's view, and for what is no view's id. 409 for a name another of the
        person's views of the grid has, and where two saves at once each make theirs
        the default: the second is refused."""
        owner = _owner(request)
        if not is_id(GridViewModel, view_id):
            raise NotFoundException()
        async with BaseRepo.open() as repo:
            view = await repo.session.get(GridViewModel, view_id)
            if view is not None and view.account_id != owner:
                raise NotFoundException()
            # The former default first: the database keeps one per grid and person.
            if data.is_default:
                await repo.session.execute(
                    update(GridViewModel)
                    .where(
                        GridViewModel.account_id == owner,
                        GridViewModel.grid == data.grid,
                        GridViewModel.id != view_id,
                        GridViewModel.is_default,
                    )
                    .values(is_default=False)
                )
            if view is None:
                view = GridViewModel(id=view_id, account_id=owner)
                repo.add(view)
            view.grid, view.name = data.grid, data.name
            view.is_default, view.config = data.is_default, data.config
            await repo.commit()
            return GridViewDocument.model_validate(view)

    @delete("/{view_id:str}")
    async def delete_grid_view(self, request: SignedInRequest, view_id: str) -> None:
        async with BaseRepo.open() as repo:
            view = await repo.session.get(GridViewModel, view_id)
            if view is not None and view.account_id == _owner(request):
                await repo.delete(view)
                await repo.commit()


def _owner(request: SignedInRequest) -> str:
    """Whose views the request is about: a person's. A key keeps none."""
    if request.user.account_id is None:
        raise NotFoundException()
    return request.user.account_id
