import pytest
from sqlalchemy import select

from src.constants.lookup_constants import Privilege, RoleType
from src.constants.static_role_values import E2E_TEST_USER_ROLE, ORG_ADMIN, ORG_COLLABORATOR
from src.db.models.agency_models import Agency
from src.db.models.entity_models import Organization, SamGovEntity
from src.db.models.user_models import (
    AgencyUser,
    AgencyUserRole,
    OrganizationUser,
    OrganizationUserRole,
    User,
)
from src.task.e2e.setup_e2e_test_users_task import (
    E2E_POOL_AGENCY_CODE,
    E2E_POOL_ORGANIZATION_ID,
    E2E_POOL_ORGANIZATION_NAME,
    E2E_POOL_ORGANIZATION_UEI,
    E2E_POOL_USER_IDS,
    SetupE2eTestUsersTask,
)
from tests.src.db.models import factories


def _run_task(db_session) -> SetupE2eTestUsersTask:
    task = SetupE2eTestUsersTask(db_session)
    task.run()
    db_session.expire_all()
    return task


def _get_pool_users(db_session) -> list[User]:
    return list(db_session.scalars(select(User).where(User.user_id.in_(E2E_POOL_USER_IDS))).all())


@pytest.fixture
def staging_env(monkeypatch):
    monkeypatch.setenv("ENVIRONMENT", "staging")


def test_creates_organization_agency_and_users(db_session, enable_factory_create, staging_env):
    """Each pool user is an E2E test user, ORG_ADMIN of the dedicated org, and an agency member."""
    _run_task(db_session)

    organization = db_session.get(Organization, E2E_POOL_ORGANIZATION_ID)
    assert organization.sam_gov_entity.uei == E2E_POOL_ORGANIZATION_UEI
    assert organization.organization_name == E2E_POOL_ORGANIZATION_NAME
    assert organization.sam_gov_entity.is_inactive is False

    agency = db_session.scalars(
        select(Agency).where(Agency.agency_code == E2E_POOL_AGENCY_CODE)
    ).one()
    assert agency.is_test_agency is True

    users = _get_pool_users(db_session)
    assert len(users) == len(E2E_POOL_USER_IDS) == 10
    for user in users:
        assert E2E_TEST_USER_ROLE.role_id in [r.role_id for r in user.internal_user_roles]
        assert [ou.organization_id for ou in user.organization_users] == [E2E_POOL_ORGANIZATION_ID]
        assert [r.role_id for r in user.organization_users[0].organization_user_roles] == [
            ORG_ADMIN.role_id
        ]
        assert [au.agency_id for au in user.agency_users] == [agency.agency_id]
        assert user.agency_users[0].agency_user_roles == []
        assert user.profile.last_name.startswith("Pool User")


def test_is_idempotent(db_session, enable_factory_create, staging_env):
    """A second run updates the same records instead of adding new ones."""
    _run_task(db_session)
    task = _run_task(db_session)

    assert task.metrics[SetupE2eTestUsersTask.Metrics.USERS_CREATED] == 0
    assert task.metrics[SetupE2eTestUsersTask.Metrics.USERS_UPDATED] == 10
    assert (
        len(
            db_session.scalars(
                select(SamGovEntity).where(SamGovEntity.uei == E2E_POOL_ORGANIZATION_UEI)
            ).all()
        )
        == 1
    )
    assert (
        len(
            db_session.scalars(
                select(OrganizationUser).where(
                    OrganizationUser.organization_id == E2E_POOL_ORGANIZATION_ID
                )
            ).all()
        )
        == 10
    )
    for user in _get_pool_users(db_session):
        assert len(user.internal_user_roles) == 1
        assert len(user.agency_users) == 1


def test_resets_changed_roles(db_session, enable_factory_create, staging_env):
    """Roles changed by hand or by a test are put back to ORG_ADMIN only."""
    _run_task(db_session)
    org_user = db_session.scalars(
        select(OrganizationUser).where(OrganizationUser.user_id == E2E_POOL_USER_IDS[0])
    ).one()
    org_user.organization_user_roles = [
        OrganizationUserRole(organization_user=org_user, role_id=ORG_COLLABORATOR.role_id)
    ]
    agency_user = db_session.scalars(
        select(AgencyUser).where(AgencyUser.user_id == E2E_POOL_USER_IDS[0])
    ).one()
    agency_role = factories.RoleFactory.create(is_agency_role=True)
    agency_user.agency_user_roles = [
        AgencyUserRole(agency_user=agency_user, role_id=agency_role.role_id)
    ]
    db_session.commit()

    _run_task(db_session)

    org_user = db_session.scalars(
        select(OrganizationUser).where(OrganizationUser.user_id == E2E_POOL_USER_IDS[0])
    ).one()
    assert [r.role_id for r in org_user.organization_user_roles] == [ORG_ADMIN.role_id]
    agency_user = db_session.scalars(
        select(AgencyUser).where(AgencyUser.user_id == E2E_POOL_USER_IDS[0])
    ).one()
    assert agency_user.agency_user_roles == []


def test_pool_users_get_e2e_tokens(client, db_session, enable_factory_create, staging_env):
    """The manager API key can fetch a session token for every pool user."""
    _run_task(db_session)
    manager = factories.UserFactory.create()
    api_key = factories.UserApiKeyFactory.create(user=manager)
    manager_role = factories.RoleFactory.create(privileges=[Privilege.MANAGE_TEST_USER_TOKEN])
    factories.LinkRoleRoleTypeFactory.create(role=manager_role, role_type=RoleType.INTERNAL)
    factories.InternalUserRoleFactory.create(user=manager, role=manager_role)

    for user_id in E2E_POOL_USER_IDS:
        resp = client.post(
            "/v1/internal/e2e-token",
            headers={"X-API-Key": api_key.raw_key},
            json={"user_id": str(user_id)},
        )
        assert resp.status_code == 200


def test_refuses_to_run_in_prod(db_session, enable_factory_create, monkeypatch):
    """The task fails rather than creating test users outside lower environments."""
    monkeypatch.setenv("ENVIRONMENT", "prod")

    with pytest.raises(Exception, match="ENVIRONMENT must be one of"):
        SetupE2eTestUsersTask(db_session).run()


def test_cli_command(cli_runner, db_session, enable_factory_create, staging_env):
    """The flask task command runs the task."""
    result = cli_runner.invoke(args=["task", "setup-e2e-test-users"])

    assert result.exit_code == 0, result.output
    assert len(_get_pool_users(db_session)) == 10
