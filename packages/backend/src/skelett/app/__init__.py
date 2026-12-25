"""An app's start in one call: Litestar with skelett's parts wired as they belong
together. What an app writes is its routes, its permissions and its models."""

from skelett.app.create_app import create_app

__all__ = ["create_app"]
