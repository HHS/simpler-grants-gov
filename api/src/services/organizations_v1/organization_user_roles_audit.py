"""Audit metadata and metrics for changes to a user's organization permissions."""

from collections.abc import Iterable
from uuid import UUID

import flask
from sqlalchemy import select

from src.adapters import db
from src.adapters.newrelic.events import record_custom_event
from src.db.models.user_models import Role
from src.services.organizations_v1.organization_audit import (
    AuditMetadataScope,
    build_role_change_metadata,
    build_scalar_change_metadata,
)

PERMISSION_UPDATE_EVENT = "permission_update"
AUDIT_SOURCE_API = "api"

ORGANIZATION_SCOPE: AuditMetadataScope = "organization"
APPLICATION_SCOPE: AuditMetadataScope = "application"


def get_role_names(db_session: db.Session, role_ids: Iterable[UUID]) -> dict[UUID, str]:
    """Look up the names of all the given roles in one query."""
    return dict(
        db_session.execute(
            select(Role.role_id, Role.role_name).where(Role.role_id.in_(set(role_ids)))
        )
        .tuples()
        .all()
    )


def build_api_role_change_metadata(
    *,
    scope: AuditMetadataScope,
    previous_role_ids: set[UUID],
    new_role_ids: set[UUID],
    role_names: dict[UUID, str],
    application_id: UUID | None = None,
) -> dict:
    return build_role_change_metadata(
        scope=scope,
        application_id=application_id,
        field="role_ids",
        added_role_ids=sorted(new_role_ids - previous_role_ids, key=str),
        removed_role_ids=sorted(previous_role_ids - new_role_ids, key=str),
        role_names=role_names,
        source=AUDIT_SOURCE_API,
        request_id=_get_request_id(),
    )


def build_api_external_change_metadata(previous_is_external: bool, new_is_external: bool) -> dict:
    return build_scalar_change_metadata(
        scope=ORGANIZATION_SCOPE,
        application_id=None,
        field="is_external",
        previous_value=previous_is_external,
        new_value=new_is_external,
        source=AUDIT_SOURCE_API,
        request_id=_get_request_id(),
    )


def record_permission_update(
    *,
    organization_id: UUID,
    target_user_id: UUID,
    acting_user_id: UUID,
    scope: AuditMetadataScope,
    field: str,
    application_id: UUID | None = None,
    roles_added: Iterable[UUID] = (),
    roles_removed: Iterable[UUID] = (),
    role_names: dict[UUID, str] | None = None,
    previous_value: bool | None = None,
    new_value: bool | None = None,
) -> None:
    """Send a permission_update custom event to New Relic."""
    record_custom_event(
        PERMISSION_UPDATE_EVENT,
        {
            "organization_id": str(organization_id),
            "application_id": str(application_id) if application_id else None,
            "target_user_id": str(target_user_id),
            "acting_user_id": str(acting_user_id),
            "scope": scope,
            "field": field,
            # New Relic event attributes can't be lists, so role IDs are comma-separated
            "roles_added": _joined_ids(roles_added),
            "roles_removed": _joined_ids(roles_removed),
            # Names in the same order as the IDs, so the dashboard can show them
            "roles_added_names": _joined_names(roles_added, role_names or {}),
            "roles_removed_names": _joined_names(roles_removed, role_names or {}),
            # Only set for single value fields like is_external
            "previous_value": previous_value,
            "new_value": new_value,
            "result": "success",
            # request_id matches the audit rows, correlation_id matches the user's
            # browser session so the event can be found next to the frontend logs
            "request_id": _get_request_id(),
            "correlation_id": _get_correlation_id(),
        },
    )


def _get_request_id() -> str | None:
    # None outside a request, e.g. when called from a script
    if not flask.has_request_context():
        return None
    return getattr(flask.g, "internal_request_id", None)


def _get_correlation_id() -> str | None:
    # None outside a request, or for direct API calls that don't send one
    if not flask.has_request_context():
        return None
    return getattr(flask.g, "correlation_id", None)


def _joined_ids(ids: Iterable[UUID]) -> str:
    return ",".join(sorted(str(id_) for id_ in ids))


def _joined_names(ids: Iterable[UUID], role_names: dict[UUID, str]) -> str:
    return ",".join(role_names.get(id_, "") for id_ in sorted(ids, key=str))
