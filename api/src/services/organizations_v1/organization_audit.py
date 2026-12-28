import logging
from collections.abc import Iterable
from typing import Any, Literal
from uuid import UUID

from src.adapters import db
from src.constants.lookup_constants import OrganizationAuditEvent
from src.db.models.entity_models import Organization, OrganizationAudit
from src.db.models.user_models import User

logger = logging.getLogger(__name__)

AuditMetadataScope = Literal["organization", "application"]


def format_role_list(role_ids: Iterable[UUID], role_names: dict[UUID, str]) -> list[dict]:
    """JSON-safe {id, name} pairs for a set of role ids, for an audit_metadata 'changes' entry."""
    return [
        {"id": str(role_id), "name": role_names.get(role_id, str(role_id))} for role_id in role_ids
    ]


def build_role_change_metadata(
    *,
    scope: AuditMetadataScope,
    application_id: UUID | None,
    field: str,
    added_role_ids: Iterable[UUID],
    removed_role_ids: Iterable[UUID],
    role_names: dict[UUID, str],
    source: str | None = None,
    revision_id: str | None = None,
    request_id: str | None = None,
) -> dict:
    """Uniform audit_metadata shape for a role-id change (organization-wide or per-application).

    Every audit row this epic writes should build its metadata through this (or
    build_scalar_change_metadata) rather than assembling the dict by hand, so the
    shape can't drift between call sites.

    source identifies what wrote the row - e.g. source="migration" with
    revision_id=<alembic revision> for a one-time migration, or source="api"
    with request_id=<flask.g.internal_request_id> for an ordinary API-driven
    change - so rows can be queried/reconciled by where they came from.
    """
    return {
        "scope": scope,
        "application_id": str(application_id) if application_id is not None else None,
        "source": source,
        "revision_id": revision_id,
        "request_id": request_id,
        "changes": [
            {
                "field": field,
                "added": format_role_list(added_role_ids, role_names),
                "removed": format_role_list(removed_role_ids, role_names),
            }
        ],
    }


def build_scalar_change_metadata(
    *,
    scope: AuditMetadataScope,
    application_id: UUID | None,
    field: str,
    previous_value: Any,
    new_value: Any,
    source: str | None = None,
    revision_id: str | None = None,
    request_id: str | None = None,
) -> dict:
    """Uniform audit_metadata shape for a scalar field change (e.g. is_external).

    source identifies what wrote the row - e.g. source="migration" with
    revision_id=<alembic revision> for a one-time migration, or source="api"
    with request_id=<flask.g.internal_request_id> for an ordinary API-driven
    change - so rows can be queried/reconciled by where they came from.
    """
    return {
        "scope": scope,
        "application_id": str(application_id) if application_id is not None else None,
        "source": source,
        "revision_id": revision_id,
        "request_id": request_id,
        "changes": [
            {
                "field": field,
                "previous": previous_value,
                "new": new_value,
            }
        ],
    }


def add_audit_event(
    db_session: db.Session,
    organization: Organization,
    user: User,
    audit_event: OrganizationAuditEvent,
    target_user: User | None = None,
    audit_metadata: dict | None = None,
) -> None:
    """Add an organization audit event and log it"""
    audit = OrganizationAudit(
        organization=organization,
        user=user,
        organization_audit_event=audit_event,
        target_user=target_user,
        audit_metadata=audit_metadata,
    )

    db_session.add(audit)
    _log_audit_event(audit)


def _log_audit_event(audit: OrganizationAudit) -> None:
    logger.info(
        "Added organization audit event",
        extra={
            "organization_id": audit.organization_id,
            "user_id": audit.user_id,
            "organization_audit_event": audit.organization_audit_event,
            "target_user_id": audit.target_user_id,
        },
    )
