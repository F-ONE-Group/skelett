from litestar import Controller, get
from skelett.access import PUBLIC


class HealthController(Controller):
    path = "/health"
    opt = PUBLIC

    @get()
    async def health(self) -> dict[str, str]:
        return {"status": "ok"}
