import datetime

from sqlalchemy import delete, select, update

from skelett.access.account_model import AccountModel
from skelett.access.api_key_model import ApiKeyModel
from skelett.access.role_model import GrantModel, RoleModel
from skelett.access.session_model import SessionModel
from skelett.database import BaseRepo


class AccessRepo(BaseRepo):
    """Accounts, their sessions and what they hold, and the API's keys."""

    async def account(self, account_id: str) -> AccountModel | None:
        return await self.session.get(AccountModel, account_id)

    async def account_by_login(self, login: str) -> AccountModel | None:
        return await self.session.scalar(
            select(AccountModel).where(AccountModel.login == login)
        )

    async def session_by_token_hash(self, token_hash: str) -> SessionModel | None:
        return await self.session.scalar(
            select(SessionModel).where(SessionModel.token_hash == token_hash)
        )

    async def end_session(self, session_id: str) -> None:
        """Ends the session, as signing out does. As a row of its own, not in bulk, so
        that what watches the sessions sees it end."""
        session = await self.session.get(SessionModel, session_id)
        if session is not None:
            await self.session.delete(session)
            await self.session.flush()

    async def end_sessions(
        self,
        account_id: str,
        *,
        but: str | None = None,
        expired_by: datetime.datetime | None = None,
    ) -> None:
        """Ends the account's sessions: all but the one named, or only the ones that
        have run out by then. Whoever is signed out by it is so row by row, so that
        what watches the sessions sees each end; what has run out ended by itself, and
        is swept away in bulk."""
        if expired_by is not None:
            await self.session.execute(
                delete(SessionModel).where(
                    SessionModel.account_id == account_id,
                    SessionModel.expires_at <= expired_by,
                )
            )
            return
        found = select(SessionModel).where(SessionModel.account_id == account_id)
        if but is not None:
            found = found.where(SessionModel.id != but)
        for session in list(await self.session.scalars(found)):
            await self.session.delete(session)
        await self.session.flush()

    async def grants(self, account_id: str) -> list[GrantModel]:
        return list(
            await self.session.scalars(
                select(GrantModel).where(GrantModel.account_id == account_id)
            )
        )

    async def role_by_name(self, name: str) -> RoleModel | None:
        return await self.session.scalar(
            select(RoleModel).where(RoleModel.name == name)
        )

    async def grant(
        self, account_id: str, role_id: str, scope: str | None
    ) -> GrantModel | None:
        return await self.session.scalar(
            select(GrantModel).where(
                GrantModel.account_id == account_id,
                GrantModel.role_id == role_id,
                GrantModel.scope.is_(None)
                if scope is None
                else GrantModel.scope == scope,
            )
        )

    async def key_by_prefix(self, prefix: str) -> ApiKeyModel | None:
        return await self.session.scalar(
            select(ApiKeyModel).where(ApiKeyModel.prefix == prefix)
        )

    async def note_key_use(
        self, key_id: str, now: datetime.datetime, unless_since: datetime.datetime
    ) -> None:
        """Notes that the key was used now, unless that was noted since then: a key
        used a hundred times a second writes once a minute."""
        await self.session.execute(
            update(ApiKeyModel)
            .where(
                ApiKeyModel.id == key_id,
                ApiKeyModel.last_used_at.is_(None)
                | (ApiKeyModel.last_used_at < unless_since),
            )
            .values(last_used_at=now, updated_at=ApiKeyModel.updated_at)
        )
