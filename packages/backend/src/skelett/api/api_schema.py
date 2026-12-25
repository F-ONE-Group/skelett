from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class ApiSchema(BaseModel):
    """What the pages read and send: camelCase on the wire.

    By alias on its own: the SQLAlchemy plugin's encoder dumps models without asking for
    it. From attributes, so a schema reads straight from its model or from a query's row.
    """

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        serialize_by_alias=True,
        from_attributes=True,
    )
