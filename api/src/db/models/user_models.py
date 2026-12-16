import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import ForeignKey, Index, UniqueConstraint, and_
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.ext.associationproxy import AssociationProxy, association_proxy
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql.functions import now as sqlnow

from src.constants.lookup_constants import (
    ExternalUserType,
    NotificationQueueStatus,
    NotificationType,
    Privilege,
    RoleType,
    UserType,
)
from src.db.models.agency_models import Agency
from src.db.models.api_schema_table import ApiSchemaTable
from src.db.models.auth_base_models import (
    BaseLinkExternalUser,
    BaseLoginGovState,
    BaseUser,
    BaseUserApiKey,
    BaseUserTokenSession,
)
from src.db.models.base import TimestampMixin
from src.db.models.competition_models import Application
from src.db.models.entity_models import Organization
from src.db.models.lookup.lookup_column import LookupColumn
from src.db.models.lookup_models import (
    LkExternalUserType,
    LkNotificationQueueStatus,
    LkNotificationType,
    LkPrivilege,
    LkRoleType,
    LkUserType,
)
from src.db.models.opportunity_models import Opportunity
from src.db.models.task_models import JobLog
from src.util import datetime_util


class User(BaseUser, ApiSchemaTable, TimestampMixin):
    __tablename__ = "user"

    user_id: Mapped[uuid.UUID] = mapped_column(UUID, primary_key=True, default=uuid.uuid4)

    saved_opportunities: Mapped[list[UserSavedOpportunity]] = relationship(
        "UserSavedOpportunity",
        back_populates="user",
        uselist=True,
        cascade="all, delete-orphan",
    )

    saved_opportunity_notifications: Mapped[list[UserSavedOpportunityNotification]] = relationship(
        "UserSavedOpportunityNotification",
        back_populates="user",
        uselist=True,
        cascade="all, delete-orphan",
    )

    saved_searches: Mapped[list[UserSavedSearch]] = relationship(
        "UserSavedSearch", back_populates="user", uselist=True, cascade="all, delete-orphan"
    )

    linked_login_gov_external_user: Mapped[LinkExternalUser | None] = relationship(
        "LinkExternalUser",
        primaryjoin=lambda: and_(
            LinkExternalUser.user_id == User.user_id,
            LinkExternalUser.external_user_type == ExternalUserType.LOGIN_GOV,
        ),
        uselist=False,
        viewonly=True,
    )

    application_users: Mapped[list[ApplicationUser]] = relationship(
        "ApplicationUser", back_populates="user", uselist=True, cascade="all, delete-orphan"
    )

    organization_users: Mapped[list[OrganizationUser]] = relationship(
        "OrganizationUser", back_populates="user", uselist=True, cascade="all, delete-orphan"
    )

    agency_users: Mapped[list[AgencyUser]] = relationship(
        "AgencyUser", back_populates="user", uselist=True, cascade="all, delete-orphan"
    )

    internal_user_roles: Mapped[list[InternalUserRole]] = relationship(
        back_populates="user",
        uselist=True,
        cascade="all, delete-orphan",
    )

    api_keys: Mapped[list[UserApiKey]] = relationship(
        "UserApiKey", back_populates="user", uselist=True, cascade="all, delete-orphan"
    )
    profile: Mapped[UserProfile | None] = relationship(
        "UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    user_type: Mapped[UserType | None] = mapped_column(
        "user_type_id",
        LookupColumn(LkUserType),
        ForeignKey(LkUserType.user_type_id),
        default=UserType.STANDARD,
    )

    notification_preferences: Mapped[list[UserNotificationPreference]] = relationship(
        "UserNotificationPreference",
        back_populates="user",
        cascade="all, delete-orphan",
    )

    @property
    def email(self) -> str | None:
        if self.linked_login_gov_external_user is not None:
            return self.linked_login_gov_external_user.email
        return None

    @property
    def first_name(self) -> str | None:
        if self.profile is not None:
            return self.profile.first_name
        return None

    @property
    def last_name(self) -> str | None:
        if self.profile is not None:
            return self.profile.last_name
        return None

    @property
    def internal_roles(self) -> list[Role]:
        return [iur.role for iur in self.internal_user_roles]


class LinkExternalUser(BaseLinkExternalUser, ApiSchemaTable, TimestampMixin):
    __tablename__ = "link_external_user"

    link_external_user_id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)

    external_user_type: Mapped[ExternalUserType] = mapped_column(
        "external_user_type_id",
        LookupColumn(LkExternalUserType),
        ForeignKey(LkExternalUserType.external_user_type_id),
        index=True,
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(User.user_id), index=True)
    user: Mapped[User] = relationship(User)


class UserTokenSession(BaseUserTokenSession, ApiSchemaTable, TimestampMixin):
    __tablename__ = "user_token_session"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(User.user_id), primary_key=True)
    token_id: Mapped[uuid.UUID] = mapped_column(primary_key=True)

    user: Mapped[User] = relationship(User)

    def get_log_extra(self) -> dict[str, Any]:
        """Get logging info"""
        return {
            "auth.token_id": self.token_id,
            "auth.user_id": self.user_id,
        }


class LoginGovState(BaseLoginGovState, ApiSchemaTable, TimestampMixin):
    """Table used to store temporary state during the OAuth login flow"""

    __tablename__ = "login_gov_state"

    login_gov_state_id: Mapped[uuid.UUID] = mapped_column(UUID, primary_key=True)


class UserSavedOpportunity(ApiSchemaTable, TimestampMixin):
    __tablename__ = "user_saved_opportunity"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(User.user_id), primary_key=True)
    opportunity_id: Mapped[uuid.UUID] = mapped_column(
        UUID, ForeignKey(Opportunity.opportunity_id), primary_key=True
    )

    last_notified_at: Mapped[datetime] = mapped_column(
        default=datetime_util.utcnow, server_default="NOW()", nullable=False
    )

    user: Mapped[User] = relationship(User, back_populates="saved_opportunities")
    opportunity: Mapped[Opportunity] = relationship(
        "Opportunity", back_populates="saved_opportunities_by_users"
    )
    is_deleted: Mapped[bool | None]


class UserSavedOpportunityNotification(ApiSchemaTable, TimestampMixin):
    """Notification settings for a user's saved opportunities.

    A row with organization_id=None represents the user's own default settings.
    A row with an organization_id represents settings scoped to that organization.

    Business logic defaults:
    - No row for user's own settings -> email_enabled=True
    - No row for an org -> email_enabled=False
    """

    __tablename__ = "user_saved_opportunity_notification"

    __table_args__ = (
        # NULLS_NOT_DISTINCT treats NULL organization_id as equal, enforcing one row per
        # (user, org) pair and one row per user where organization_id IS NULL.
        UniqueConstraint(
            "user_id",
            "organization_id",
            postgresql_nulls_not_distinct=True,
        ),
        ApiSchemaTable.__table_args__,
    )

    user_saved_opportunity_notification_id: Mapped[uuid.UUID] = mapped_column(
        UUID, primary_key=True, default=uuid.uuid4
    )

    user_id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey(User.user_id), index=True)
    user: Mapped[User] = relationship(User, back_populates="saved_opportunity_notifications")

    organization_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID, ForeignKey(Organization.organization_id), index=True
    )
    organization: Mapped[Organization | None] = relationship(Organization)

    # Defaults to True for user's own settings (organization_id IS NULL), False for org-scoped rows.
    email_enabled: Mapped[bool] = mapped_column(
        default=lambda ctx: ctx.get_current_parameters().get("organization_id") is None
    )


class UserSavedSearch(ApiSchemaTable, TimestampMixin):
    """Table for storing saved search queries for users"""

    __tablename__ = "user_saved_search"

    saved_search_id: Mapped[uuid.UUID] = mapped_column(UUID, primary_key=True, default=uuid.uuid4)

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(User.user_id), index=True)
    user: Mapped[User] = relationship(User, back_populates="saved_searches")

    search_query: Mapped[dict] = mapped_column(JSONB)

    name: Mapped[str]

    last_notified_at: Mapped[datetime] = mapped_column(
        nullable=False,
        default=datetime_util.utcnow,
        server_default=sqlnow(),
    )

    searched_opportunity_ids: Mapped[list[uuid.UUID]] = mapped_column(ARRAY(UUID))
    is_deleted: Mapped[bool | None]


class UserNotificationLog(ApiSchemaTable, TimestampMixin):
    __tablename__ = "user_notification_log"

    user_notification_log_id: Mapped[uuid.UUID] = mapped_column(
        UUID, primary_key=True, default=uuid.uuid4
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(User.user_id), index=True)
    user: Mapped[User] = relationship(User)

    notification_reason: Mapped[str]
    notification_sent: Mapped[bool]


class UserOpportunityNotificationLog(ApiSchemaTable, TimestampMixin):
    __tablename__ = "user_opportunity_notification_log"

    user_opportunity_notification_log_id: Mapped[uuid.UUID] = mapped_column(
        UUID, primary_key=True, default=uuid.uuid4
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(User.user_id), index=True)
    user: Mapped[User] = relationship(User)

    opportunity_id: Mapped[uuid.UUID] = mapped_column(
        UUID, ForeignKey(Opportunity.opportunity_id), index=True
    )
    opportunity: Mapped[Opportunity] = relationship(
        "Opportunity", back_populates="all_opportunity_notification_logs"
    )


class ApplicationUser(ApiSchemaTable, TimestampMixin):
    """Link table between User and Application"""

    __tablename__ = "application_user"

    __table_args__ = (
        # A user can only be associated with an application once
        UniqueConstraint("application_id", "user_id"),
        # Need to define the table args like this to inherit whatever we set on the super table
        # otherwise we end up overwriting things and Alembic remakes the whole table
        ApiSchemaTable.__table_args__,
    )

    application_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID, primary_key=True, default=uuid.uuid4
    )

    application_id: Mapped[uuid.UUID] = mapped_column(
        UUID,
        ForeignKey("api.application.application_id"),
        index=True,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey("api.user.user_id"), index=True)

    application: Mapped[Application] = relationship(Application, back_populates="application_users")
    user: Mapped[User] = relationship(User, back_populates="application_users")
    application_user_roles: Mapped[list[ApplicationUserRole]] = relationship(
        back_populates="application_user",
        uselist=True,
        cascade="all, delete-orphan",
        lazy="selectin",  # preload roles
    )

    @property
    def roles(self) -> list[Role]:
        return [aur.role for aur in self.application_user_roles]


class OrganizationUser(ApiSchemaTable, TimestampMixin):
    __tablename__ = "organization_user"

    __table_args__ = (
        # A user can only be in an organization once
        UniqueConstraint("organization_id", "user_id"),
        # Need to define the table args like this to inherit whatever we set on the super table
        # otherwise we end up overwriting things and Alembic remakes the whole table
        ApiSchemaTable.__table_args__,
    )

    organization_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID, primary_key=True, default=uuid.uuid4
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID, ForeignKey(Organization.organization_id), index=True
    )
    organization: Mapped[Organization] = relationship(
        Organization, back_populates="organization_users", uselist=False
    )
    organization_user_roles: Mapped[list[OrganizationUserRole]] = relationship(
        back_populates="organization_user",
        uselist=True,
        cascade="all, delete-orphan",
        lazy="selectin",  # preload roles
    )

    user_id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey(User.user_id), index=True)
    user: Mapped[User] = relationship(User, back_populates="organization_users", uselist=False)

    # Whether the user is an external collaborator (for example a consultant) rather than
    # staff of the organization
    is_external: Mapped[bool] = mapped_column(default=False, server_default="false")

    @property
    def roles(self) -> list[Role]:
        return [our.role for our in self.organization_user_roles]


class SuppressedEmail(ApiSchemaTable, TimestampMixin):
    __tablename__ = "suppressed_email"

    suppressed_email_id: Mapped[uuid.UUID] = mapped_column(
        UUID, primary_key=True, default=uuid.uuid4
    )
    email: Mapped[str] = mapped_column(index=True)
    reason: Mapped[str]
    last_update_time: Mapped[datetime] = mapped_column(index=True)


class UserApiKey(BaseUserApiKey, ApiSchemaTable, TimestampMixin):
    """API Key table for user authentication to the API"""

    __tablename__ = "user_api_key"

    api_key_id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(User.user_id), index=True)

    user: Mapped[User] = relationship(User, back_populates="api_keys", uselist=False)

    def get_log_extra(self) -> dict[str, Any]:
        """Get logging info"""
        return {
            "auth.api_key_id": self.api_key_id,
            "auth.user_id": self.user_id,
        }


class Role(ApiSchemaTable, TimestampMixin):
    __tablename__ = "role"

    role_id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    role_name: Mapped[str]
    is_core: Mapped[bool] = mapped_column(default=False)

    link_privileges: Mapped[list[LinkRolePrivilege]] = relationship(
        back_populates="role",
        uselist=True,
        cascade="all, delete-orphan",
        lazy="selectin",  # preload privileges
    )
    link_role_types: Mapped[list[LinkRoleRoleType]] = relationship(
        back_populates="role", uselist=True, cascade="all, delete-orphan"
    )

    privileges: AssociationProxy[set[Privilege]] = association_proxy(
        "link_privileges",
        "privilege",
        creator=lambda obj: LinkRolePrivilege(privilege=obj),
    )
    role_types: AssociationProxy[set[RoleType]] = association_proxy(
        "link_role_types",
        "role_type",
        creator=lambda obj: LinkRoleRoleType(role_type=obj),
    )


class LinkRoleRoleType(ApiSchemaTable, TimestampMixin):
    __tablename__ = "link_role_role_type"

    role_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(Role.role_id), primary_key=True)
    role: Mapped[Role] = relationship(Role)

    role_type: Mapped[RoleType] = mapped_column(
        "role_type_id",
        LookupColumn(LkRoleType),
        ForeignKey(LkRoleType.role_type_id),
        primary_key=True,
        index=True,
    )


class LinkRolePrivilege(ApiSchemaTable, TimestampMixin):
    __tablename__ = "link_role_privilege"

    role_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(Role.role_id), primary_key=True)
    role: Mapped[Role] = relationship(Role)

    privilege: Mapped[Privilege] = mapped_column(
        "privilege_id",
        LookupColumn(LkPrivilege),
        ForeignKey(LkPrivilege.privilege_id),
        primary_key=True,
        index=True,
    )


class InternalUserRole(ApiSchemaTable, TimestampMixin):
    __tablename__ = "internal_user_role"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(User.user_id), primary_key=True)
    user: Mapped[User] = relationship(User)

    role_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(Role.role_id), primary_key=True)
    role: Mapped[Role] = relationship(Role, lazy="selectin")  # preload role


class ApplicationUserRole(ApiSchemaTable, TimestampMixin):
    __tablename__ = "application_user_role"

    application_user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey(ApplicationUser.application_user_id), primary_key=True
    )
    application_user: Mapped[ApplicationUser] = relationship(ApplicationUser)

    role_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(Role.role_id), primary_key=True)
    role: Mapped[Role] = relationship(Role, lazy="selectin")  # preload role


class OrganizationUserRole(ApiSchemaTable, TimestampMixin):
    __tablename__ = "organization_user_role"

    organization_user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey(OrganizationUser.organization_user_id), primary_key=True
    )
    organization_user: Mapped[OrganizationUser] = relationship(
        OrganizationUser, back_populates="organization_user_roles"
    )

    role_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(Role.role_id), primary_key=True)
    role: Mapped[Role] = relationship(Role, lazy="selectin")  # preload role


class AgencyUser(ApiSchemaTable, TimestampMixin):
    __tablename__ = "agency_user"

    agency_user_id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    agency_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(Agency.agency_id), index=True)
    agency: Mapped[Agency] = relationship(Agency)

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(User.user_id), index=True)
    user: Mapped[User] = relationship(User)
    agency_user_roles: Mapped[list[AgencyUserRole]] = relationship(
        back_populates="agency_user",
        uselist=True,
        cascade="all, delete-orphan",
        lazy="selectin",  # preload roles
    )

    @property
    def roles(self) -> list[Role]:
        return [aur.role for aur in self.agency_user_roles]


class AgencyUserRole(ApiSchemaTable, TimestampMixin):
    __tablename__ = "agency_user_role"

    agency_user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey(AgencyUser.agency_user_id), primary_key=True
    )
    agency_user: Mapped[AgencyUser] = relationship(AgencyUser)

    role_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(Role.role_id), primary_key=True)
    role: Mapped[Role] = relationship(Role, lazy="selectin")  # preload role


class UserProfile(ApiSchemaTable, TimestampMixin):
    __tablename__ = "user_profile"
    user_profile_id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey(User.user_id), unique=True)
    user: Mapped[User] = relationship(User, back_populates="profile", uselist=False)

    first_name: Mapped[str]
    middle_name: Mapped[str | None]
    last_name: Mapped[str]


class LegacyCertificate(ApiSchemaTable, TimestampMixin):
    __tablename__ = "legacy_certificate"

    legacy_certificate_id: Mapped[uuid.UUID] = mapped_column(
        UUID, primary_key=True, default=uuid.uuid4
    )
    cert_id: Mapped[str] = mapped_column(index=True)
    serial_number: Mapped[str] = mapped_column(index=True)
    expiration_date: Mapped[date] = mapped_column(index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey(User.user_id))
    user: Mapped[User] = relationship(User)
    agency_id: Mapped[uuid.UUID | None] = mapped_column(UUID, ForeignKey(Agency.agency_id))
    agency: Mapped[Agency | None] = relationship(Agency)
    organization_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID, ForeignKey(Organization.organization_id)
    )
    organization: Mapped[Organization | None] = relationship(Organization)


class UserNotificationPreference(ApiSchemaTable, TimestampMixin):
    __tablename__ = "user_notification_preference"

    __table_args__ = (
        UniqueConstraint("user_id", "notification_type_id"),
        ApiSchemaTable.__table_args__,
    )

    user_notification_preference_id: Mapped[uuid.UUID] = mapped_column(
        UUID, primary_key=True, default=uuid.uuid4
    )
    is_enabled: Mapped[bool] = mapped_column(nullable=False)

    notification_type: Mapped[NotificationType] = mapped_column(
        "notification_type_id",
        LookupColumn(LkNotificationType),
        ForeignKey(LkNotificationType.notification_type_id),
        nullable=False,
    )

    user_id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey(User.user_id))
    user: Mapped[User] = relationship(User, back_populates="notification_preferences")


class NotificationJobContent(ApiSchemaTable, TimestampMixin):
    """Rendered email content for a notification job.

    A job can store one shared email for every recipient or one email per recipient,
    so job_id is indexed but not unique.
    """

    __tablename__ = "notification_job_content"

    notification_job_content_id: Mapped[uuid.UUID] = mapped_column(
        UUID, primary_key=True, default=uuid.uuid4
    )

    job_id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey(JobLog.job_id), index=True)
    job: Mapped[JobLog] = relationship(JobLog)

    notification_type: Mapped[NotificationType] = mapped_column(
        "notification_type_id",
        LookupColumn(LkNotificationType),
        ForeignKey(LkNotificationType.notification_type_id),
        nullable=False,
    )

    subject: Mapped[str]
    email_body: Mapped[str]


class NotificationQueue(ApiSchemaTable, TimestampMixin):
    """Work queue and per-recipient send log for a bulk notification job"""

    __tablename__ = "notification_queue"

    __table_args__ = (
        UniqueConstraint("job_content_id", "user_id"),
        # Supports the processor's drain query, which filters on status and orders by created_at
        Index(
            "notification_queue_status_created_at_idx", "notification_queue_status_id", "created_at"
        ),
        ApiSchemaTable.__table_args__,
    )

    notification_queue_id: Mapped[uuid.UUID] = mapped_column(
        UUID, primary_key=True, default=uuid.uuid4
    )

    job_content_id: Mapped[uuid.UUID] = mapped_column(
        UUID, ForeignKey(NotificationJobContent.notification_job_content_id)
    )
    job_content: Mapped[NotificationJobContent] = relationship(NotificationJobContent)

    user_id: Mapped[uuid.UUID] = mapped_column(UUID, ForeignKey(User.user_id))
    user: Mapped[User] = relationship(User)

    status: Mapped[NotificationQueueStatus] = mapped_column(
        "notification_queue_status_id",
        LookupColumn(LkNotificationQueueStatus),
        ForeignKey(LkNotificationQueueStatus.notification_queue_status_id),
        nullable=False,
    )

    ses_message_id: Mapped[str | None]

    # How many times the processor has picked up this row, so it can stop retrying
    attempt_count: Mapped[int] = mapped_column(default=0, server_default="0")
