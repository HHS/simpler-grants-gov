"""
Provision the dedicated organization and pool of org-admin users that deployed E2E runs log in as.

Every concurrent E2E process (six Chrome shards and one mobile job on staging) needs its own
identity so they don't interfere with each other's data or share per-user limits such as the
pending file upload rate limit. The frontend picks one of these users per process; see
frontend/tests/e2e/utils/auth/sharded-test-user-utils.ts, which lists the same ids.

The task is idempotent: it uses static ids, creates anything missing and resets the roles of
existing records, so it is safe to run again in any lower environment.

Run it in a deployed environment with:

    bin/run-command api <environment> '["flask", "task", "setup-e2e-test-users"]'
"""

import logging
import os
import uuid
from datetime import date
from enum import StrEnum

from sqlalchemy import select

import src.adapters.db as db
import src.adapters.db.flask_db as flask_db
from src.constants.lookup_constants import AgencySubmissionNotificationSetting, JobType, UserType
from src.constants.static_role_values import E2E_TEST_USER_ROLE, ORG_ADMIN
from src.db.models.agency_models import Agency
from src.db.models.entity_models import Organization, SamGovEntity
from src.db.models.user_models import (
    AgencyUser,
    InternalUserRole,
    OrganizationUser,
    OrganizationUserRole,
    User,
    UserProfile,
)
from src.services.internal.create_e2e_token import LOWER_ENVIRONMENTS
from src.task.ecs_background_task import ecs_background_task
from src.task.task import Task
from src.task.task_blueprint import task_blueprint
from src.util import datetime_util

logger = logging.getLogger(__name__)

E2E_POOL_ORGANIZATION_ID = uuid.UUID("71935852-9473-403e-b729-31a4f35efd1c")
E2E_POOL_ORGANIZATION_NAME = "Simpler Grants E2E Automation Organization"
E2E_POOL_ORGANIZATION_UEI = "E2EPOOLORG01"
E2E_POOL_ORGANIZATION_POC_EMAIL = "e2e-automation-org@example.com"
# Far enough out that the SAM.gov registration never expires during a test run.
E2E_POOL_SAM_EXPIRATION_DATE = date(2099, 12, 31)

E2E_POOL_AGENCY_ID = uuid.UUID("a38109bf-0d3f-4aa9-b967-c514bcfeb3ff")
E2E_POOL_AGENCY_CODE = "E2EPOOL"
E2E_POOL_AGENCY_NAME = "E2E Automation Agency"

# Keep in sync with the staging pool in frontend/tests/e2e/utils/auth/sharded-test-user-utils.ts.
E2E_POOL_USER_IDS = [
    uuid.UUID("be76fdb3-9305-414f-a42d-bb72a8691819"),
    uuid.UUID("f3b71d61-4982-493a-a245-005b767ced32"),
    uuid.UUID("22d9a630-1850-4a2b-8850-037732fe7f9b"),
    uuid.UUID("6fd21eb8-80c8-4a0b-9049-938cd43311b1"),
    uuid.UUID("311e2e67-e8d3-43c4-a16c-7a488459decf"),
    uuid.UUID("953ab962-fdfd-4ad4-a61d-6f28e4b17d9a"),
    uuid.UUID("d8452acb-1822-45aa-a6a6-36a3b5785526"),
    uuid.UUID("43b1e003-b79c-4b4f-9191-c50956e982b9"),
    uuid.UUID("4e0e6e56-0fe7-49ee-9f64-767dd8c70cd6"),
    uuid.UUID("34474a90-d3b7-4fa9-92a6-932987c601dc"),
]


@task_blueprint.cli.command(
    "setup-e2e-test-users",
    help="Create or update the dedicated E2E organization and its pool of org-admin test users",
)
@flask_db.with_db_session()
@ecs_background_task(task_name=JobType.SETUP_E2E_TEST_USERS)
def setup_e2e_test_users(db_session: db.Session) -> None:
    SetupE2eTestUsersTask(db_session).run()


class SetupE2eTestUsersTask(Task):

    class Metrics(StrEnum):
        USERS_CREATED = "users_created"
        USERS_UPDATED = "users_updated"

    def __init__(self, db_session: db.Session) -> None:
        super().__init__(db_session)
        self.environment = os.getenv("ENVIRONMENT")

    def run_task(self) -> None:
        # E2E tokens can only be fetched in these environments, so the users are useless anywhere
        # else. Refusing to run elsewhere also keeps test users out of production.
        if self.environment not in LOWER_ENVIRONMENTS:
            raise Exception(f"ENVIRONMENT must be one of {sorted(LOWER_ENVIRONMENTS)}")

        with self.db_session.begin():
            organization = self.setup_organization()
            agency = self.setup_agency()
            for index, user_id in enumerate(E2E_POOL_USER_IDS, start=1):
                self.setup_user(user_id, index, organization, agency)

    def setup_organization(self) -> Organization:
        sam_gov_entity = self.db_session.execute(
            select(SamGovEntity).where(SamGovEntity.uei == E2E_POOL_ORGANIZATION_UEI)
        ).scalar_one_or_none()
        if sam_gov_entity is None:
            today = datetime_util.get_now_us_eastern_date()
            sam_gov_entity = SamGovEntity(
                uei=E2E_POOL_ORGANIZATION_UEI,
                initial_registration_date=today,
                last_update_date=today,
            )
            self.db_session.add(sam_gov_entity)

        sam_gov_entity.legal_business_name = E2E_POOL_ORGANIZATION_NAME
        sam_gov_entity.expiration_date = E2E_POOL_SAM_EXPIRATION_DATE
        sam_gov_entity.ebiz_poc_email = E2E_POOL_ORGANIZATION_POC_EMAIL
        sam_gov_entity.ebiz_poc_first_name = "E2E"
        sam_gov_entity.ebiz_poc_last_name = "Automation"
        sam_gov_entity.has_debt_subject_to_offset = False
        sam_gov_entity.has_exclusion_status = False
        sam_gov_entity.is_inactive = False
        sam_gov_entity.inactivated_at = None

        organization = self.db_session.get(Organization, E2E_POOL_ORGANIZATION_ID)
        if organization is None:
            organization = Organization(organization_id=E2E_POOL_ORGANIZATION_ID)
            self.db_session.add(organization)
        organization.sam_gov_entity = sam_gov_entity

        return organization

    def setup_agency(self) -> Agency:
        agency = self.db_session.execute(
            select(Agency).where(Agency.agency_code == E2E_POOL_AGENCY_CODE)
        ).scalar_one_or_none()
        if agency is None:
            agency = Agency(
                agency_id=E2E_POOL_AGENCY_ID,
                agency_code=E2E_POOL_AGENCY_CODE,
                assistance_listing_number="00",
            )
            self.db_session.add(agency)

        agency.agency_name = E2E_POOL_AGENCY_NAME
        # Test agencies are left out of the public agency list and opportunity search.
        agency.is_test_agency = True
        agency.agency_submission_notification_setting = AgencySubmissionNotificationSetting.NEVER

        return agency

    def setup_user(
        self, user_id: uuid.UUID, index: int, organization: Organization, agency: Agency
    ) -> None:
        user = self.db_session.get(User, user_id)
        if user is None:
            user = User(user_id=user_id, user_type=UserType.STANDARD)
            self.db_session.add(user)
            self.increment(self.Metrics.USERS_CREATED)
        else:
            self.increment(self.Metrics.USERS_UPDATED)

        last_name = f"Pool User {index:02d}"
        if user.profile is None:
            user.profile = UserProfile(first_name="E2E", last_name=last_name)
        user.profile.first_name = "E2E"
        user.profile.last_name = last_name

        # E2E_TEST_USER_ROLE grants READ_TEST_USER_TOKEN, which lets the manager API key fetch a
        # session token for this user from POST /v1/internal/e2e-token.
        if not any(r.role_id == E2E_TEST_USER_ROLE.role_id for r in user.internal_user_roles):
            user.internal_user_roles.append(
                InternalUserRole(user=user, role_id=E2E_TEST_USER_ROLE.role_id)
            )

        org_user = next(
            (
                ou
                for ou in user.organization_users
                if ou.organization_id == organization.organization_id
            ),
            None,
        )
        if org_user is None:
            org_user = OrganizationUser(user=user, organization=organization)
            self.db_session.add(org_user)
        if [r.role_id for r in org_user.organization_user_roles] != [ORG_ADMIN.role_id]:
            org_user.organization_user_roles = [
                OrganizationUserRole(organization_user=org_user, role_id=ORG_ADMIN.role_id)
            ]

        # Membership with no roles, matching the local primaryOrgAdmin: tests that need a user
        # without any agency use the separate noAgencyUser.
        agency_user = next(
            (au for au in user.agency_users if au.agency_id == agency.agency_id), None
        )
        if agency_user is None:
            agency_user = AgencyUser(user=user, agency=agency)
            self.db_session.add(agency_user)
        if agency_user.agency_user_roles:
            agency_user.agency_user_roles = []

        logger.info(
            "Set up E2E pool user",
            extra={
                "user_id": user_id,
                "organization_id": organization.organization_id,
                "agency_code": agency.agency_code,
            },
        )
