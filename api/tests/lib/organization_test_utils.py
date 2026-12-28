"""Test utilities for organization-related tests."""

from src.auth.api_jwt_auth import create_jwt_for_user
from src.constants.lookup_constants import Privilege
from src.db.migrations.utils import LEGACY_ORG_MEMBER_ROLE_ID
from src.db.models.user_models import Role
from tests.src.db.models.factories import (
    ApplicationUserFactory,
    ApplicationUserRoleFactory,
    LinkExternalUserFactory,
    OrganizationFactory,
    OrganizationUserFactory,
    OrganizationUserRoleFactory,
    RoleFactory,
    SamGovEntityFactory,
    UserFactory,
    UserProfileFactory,
)


def create_user_in_org(
    db_session,
    organization=None,
    sam_gov_entity=None,
    role=None,
    privileges: list[Privilege] = None,
    email=None,
    first_name=None,
    last_name=None,
    **kwargs,
) -> tuple:
    """Create a user in an organization with specified privileges.

    This utility function reduces the boilerplate of creating a user, organization,
    role, and all the necessary relationships for testing organization endpoints.

    Args:
        privileges: List of privileges to grant the user
        db_session: Database session for creating JWT token
        organization: Existing organization to use (creates new one if None)
        sam_gov_entity: SAM.gov entity to associate with organization
        role: Role to assign to user
        email: Optional email address for the user
        first_name: Optional first name for user profile (creates profile if provided)
        last_name: Optional last name for user profile (creates profile if provided)
        **kwargs: Additional arguments passed to factory creation

    Returns:
        tuple: (user, organization, token) - The created user, organization, and JWT token
    """
    # Create user with external login
    user = UserFactory.create()
    link_kwargs = {"user": user}
    if email is not None:
        link_kwargs["email"] = email
    LinkExternalUserFactory.create(**link_kwargs)

    # Create user profile if first_name or last_name provided
    if first_name is not None or last_name is not None:
        profile_kwargs = {"user": user}
        if first_name is not None:
            profile_kwargs["first_name"] = first_name
        if last_name is not None:
            profile_kwargs["last_name"] = last_name
        UserProfileFactory.create(**profile_kwargs)

    # Create organization if not provided
    if organization is None:
        org_kwargs = {}
        if sam_gov_entity is not None:
            org_kwargs["sam_gov_entity"] = sam_gov_entity
        elif kwargs.get("with_sam_gov_entity"):
            org_kwargs["sam_gov_entity"] = SamGovEntityFactory.create()
        elif kwargs.get("without_sam_gov_entity"):
            org_kwargs["sam_gov_entity"] = None

        organization = OrganizationFactory.create(**org_kwargs)

    # Create role with specified privileges (only if privileges provided)
    if privileges:
        role = RoleFactory.create(privileges=privileges, is_org_role=True)

    # Create organization-user relationship
    org_user = OrganizationUserFactory.create(user=user, organization=organization)

    # Assign role to organization-user if either a role or privileges were provided
    if privileges or role:
        OrganizationUserRoleFactory.create(organization_user=org_user, role=role)

    # Create JWT token
    token, _ = create_jwt_for_user(user, db_session)
    db_session.commit()

    return user, organization, token


def create_user_not_in_org(db_session) -> tuple:
    """Create a user that is NOT a member of any organization.

    Args:
        db_session: Database session for creating JWT token

    Returns:
        tuple: (user, token) - The created user and JWT token
    """
    # Create user with external login
    user = UserFactory.create()
    LinkExternalUserFactory.create(user=user)

    # Create JWT token
    token, _ = create_jwt_for_user(user, db_session)
    db_session.commit()

    return user, token


def create_org_user_with_roles(db_session, organization, role_ids):
    """Create an organization user with the given static roles."""
    org_user = OrganizationUserFactory.create(organization=organization)
    for role_id in role_ids:
        OrganizationUserRoleFactory.create(
            organization_user=org_user, role=db_session.get(Role, role_id)
        )
    return org_user


def create_application_roles(db_session, application, user, role_ids):
    """Give the user the given static roles on an application."""
    app_user = ApplicationUserFactory.create(application=application, user=user)
    for role_id in role_ids:
        ApplicationUserRoleFactory.create(
            application_user=app_user, role=db_session.get(Role, role_id)
        )
    return app_user


def create_legacy_member_role(db_session) -> Role:
    """The retired Member role is no longer synced from static_role_values.py, so
    tests of the migrations that move users off it and delete it create it here."""
    member_role = db_session.merge(
        Role(role_id=LEGACY_ORG_MEMBER_ROLE_ID, role_name="Organization Member", is_core=False)
    )
    db_session.commit()
    return member_role
