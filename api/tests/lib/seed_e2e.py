import logging
import uuid

from pydantic import Field

import src.adapters.db as db
from src.constants.static_role_values import (
    E2E_TEST_USER_MANAGER_ROLE,
    MODIFY_APPLICATIONS,
    ORG_ADMIN,
    ORG_COLLABORATOR,
    SUBMIT_APPLICATIONS,
    VIEW_APPLICATIONS,
)
from src.util.env_config import PydanticBaseEnvConfig
from tests.lib.seed_agencies_and_users import setup_agency
from tests.lib.seed_data_utils import UserBuilder
from tests.lib.seed_orgs_and_users import setup_org

logger = logging.getLogger(__name__)

###############################
# This script will
# * seed the local database with one or more test users for fake or potentially real logins from
#   automated e2e tests. Each is flagged via UserBuilder.with_e2e_test_user(), which grants
#   E2E_TEST_USER_ROLE (the READ_TEST_USER_TOKEN privilege) so its auth token can be returned via
#   POST /v1/internal/e2e-token.
# * seed a "manager" user whose API key the e2e orchestrator uses to call
#   POST /v1/internal/e2e-token (mirrors the staging manager-key flow)
#
# To add a new test user, add another UserBuilder(...).with_e2e_test_user()... block below with a
# static user id.
###############################

# Static UUID for the local E2E manager user. Documented to QA alongside the
# test user UUIDs.
E2E_MANAGER_USER_ID = uuid.UUID("c3d4e5f6-a7b8-4c5d-9e0f-1a2b3c4d5e6f")

# Dedicated agency for the E2E test users. Kept separate from the agencies in
# seed_agencies_and_users so data created by E2E runs stays isolated.
E2E_AGENCY_ID = uuid.UUID("d4e5f6a7-b8c9-4d5e-9f0a-1b2c3d4e5f60")

# Dedicated organization for E2E test users that need organization membership.
# Mirrors the setup of the staging test user's organization. This id is
# local-only and does not need to match staging's organization id.
E2E_ORGANIZATION_ID = uuid.UUID("e5f6a7b8-c9d0-4e5f-8a0b-1c2d3e4f5061")

# Additional identities equivalent to the primary test user above (same org,
# same agency, same roles), seeded so concurrently-running local/CI workers
# don't all mutate (create applications/opportunities as) the exact same
# user. See utils/auth/sharded-test-user-utils.ts on the frontend side,
# which picks one of these per concurrently-running worker. Sized to match
# the default PLAYWRIGHT_WORKERS=10 in ci-frontend-e2e.yml, so each worker
# gets its own user; grow it if the worker count is raised.
E2E_PRIMARY_ORG_ADMIN_POOL_USER_IDS = [
    uuid.UUID("f15c7491-7ebc-4f4f-8de6-3ac0594d9c63"),  # pool[0] == primaryOrgAdmin above
    uuid.UUID("f25c7491-7ebc-4f4f-8de6-3ac0594d9c64"),  # pool[1]
    uuid.UUID("f35c7491-7ebc-4f4f-8de6-3ac0594d9c65"),  # pool[2]
    uuid.UUID("f45c7491-7ebc-4f4f-8de6-3ac0594d9c66"),  # pool[3]
    uuid.UUID("f55c7491-7ebc-4f4f-8de6-3ac0594d9c67"),  # pool[4]
    uuid.UUID("f65c7491-7ebc-4f4f-8de6-3ac0594d9c68"),  # pool[5]
    uuid.UUID("f75c7491-7ebc-4f4f-8de6-3ac0594d9c69"),  # pool[6]
    uuid.UUID("f85c7491-7ebc-4f4f-8de6-3ac0594d9c6a"),  # pool[7]
    uuid.UUID("f95c7491-7ebc-4f4f-8de6-3ac0594d9c6b"),  # pool[8]
    uuid.UUID("fa5c7491-7ebc-4f4f-8de6-3ac0594d9c6c"),  # pool[9]
]

# Collaborator in the same organization whose permissions no test changes. Specs that
# need a Collaborator with access to all applications (starting and submitting one,
# viewing rosters) log in as this user. Not part of the pool below.
E2E_STABLE_ORG_COLLABORATOR_USER_ID = uuid.UUID("c01ab0f0-7d2e-4f3a-8b4c-5d6e7f8a9bf0")

# Collaborators in the same organization as the org admins above. Tests that change a
# Collaborator's permissions log in as one of these, one per concurrently-running worker,
# so they never change the shared E2E_ORG_MEMBER_USER_ID or each other's user. Must match
# ORG_COLLABORATOR_POOL_IDS in utils/auth/sharded-test-user-utils.ts on the frontend side.
E2E_ORG_COLLABORATOR_POOL_USER_IDS = [
    uuid.UUID("c01ab001-7d2e-4f3a-8b4c-5d6e7f8a9b01"),
    uuid.UUID("c01ab002-7d2e-4f3a-8b4c-5d6e7f8a9b02"),
    uuid.UUID("c01ab003-7d2e-4f3a-8b4c-5d6e7f8a9b03"),
    uuid.UUID("c01ab004-7d2e-4f3a-8b4c-5d6e7f8a9b04"),
    uuid.UUID("c01ab005-7d2e-4f3a-8b4c-5d6e7f8a9b05"),
    uuid.UUID("c01ab006-7d2e-4f3a-8b4c-5d6e7f8a9b06"),
    uuid.UUID("c01ab007-7d2e-4f3a-8b4c-5d6e7f8a9b07"),
    uuid.UUID("c01ab008-7d2e-4f3a-8b4c-5d6e7f8a9b08"),
    uuid.UUID("c01ab009-7d2e-4f3a-8b4c-5d6e7f8a9b09"),
    uuid.UUID("c01ab00a-7d2e-4f3a-8b4c-5d6e7f8a9b0a"),
]

# "Sally's Soup Emporium": the organization the primary E2E user (one_org_user in
# seed_orgs_and_users.py) is ORG_ADMIN of. Pool users must belong to it too so
# application-creation tests can select the same organization.
SALLY_ORG_ID = uuid.UUID("47d95649-c70d-44d9-ae78-68bf848e32f8")

# Static id for the secondary E2E test user, a member of the E2E test organization.
E2E_ORG_MEMBER_USER_ID = uuid.UUID("a7b8c9d0-e1f2-4a3b-8c4d-5e6f7a8b9c0d")
# Static id for the local no-agency E2E test user.
# This user is seeded ahead of the no-agency branch tests that need a
# fully authenticated user with no agency memberships.
E2E_NO_AGENCY_USER_ID = uuid.UUID("c0ffee00-1234-4e56-89ab-cdef01234567")


class _SeedE2EConfig(PydanticBaseEnvConfig):
    local_test_user_manager_api_key: str = Field(alias="LOCAL_TEST_USER_MANAGER_API_KEY")


def _build_users_and_tokens(db_session: db.Session) -> None:
    config = _SeedE2EConfig()

    e2e_agency = setup_agency(
        db_session,
        agency_id=E2E_AGENCY_ID,
        agency_code="E2E",
        agency_name="E2E Test Agency",
    )
    e2e_organization = setup_org(
        db_session,
        organization_id=E2E_ORGANIZATION_ID,
        legal_business_name="E2E Test Organization",
        uei="FAKEUEIE2E01",
    )

    # Primary test user. Reuses the seeded one_org_user id so the spoofed E2E session always has
    # organization membership in local/CI runs.
    (
        UserBuilder(uuid.UUID("f15c7491-7ebc-4f4f-8de6-3ac0594d9c63"), db_session, "user for e2e")
        .with_e2e_test_user()
        .with_api_key("e2e-test-key")
        .with_agency(e2e_agency, roles=[])
        .build()
    )

    # Additional identities equivalent to the primary test user above (same
    # setup, different id), so concurrently-running local/CI workers each
    # mutate a different "org admin" instead of all colliding on one. See
    # E2E_PRIMARY_ORG_ADMIN_POOL_USER_IDS above and
    # utils/auth/sharded-test-user-utils.ts on the frontend side.
    sally_org = setup_org(
        db_session,
        organization_id=SALLY_ORG_ID,
        legal_business_name="Sally's Soup Emporium",
        uei="FAKEUEI11111",
    )

    for pool_user_id in E2E_PRIMARY_ORG_ADMIN_POOL_USER_IDS[1:]:
        (
            UserBuilder(pool_user_id, db_session, "user for e2e (pool)")
            .with_e2e_test_user()
            .with_organization(sally_org, roles=[ORG_ADMIN])
            .with_agency(e2e_agency, roles=[])
            .build()
        )

    (
        UserBuilder(
            E2E_STABLE_ORG_COLLABORATOR_USER_ID, db_session, "e2e org collaborator (stable)"
        )
        .with_e2e_test_user()
        .with_oauth_login("e2e_org_collaborator_stable")
        .with_organization(
            sally_org,
            roles=[ORG_COLLABORATOR, VIEW_APPLICATIONS, MODIFY_APPLICATIONS, SUBMIT_APPLICATIONS],
        )
        .build()
    )

    # The oauth login gives each user an email, which the organization rosters show and
    # tests use to find the user's row.
    for index, collaborator_user_id in enumerate(E2E_ORG_COLLABORATOR_POOL_USER_IDS):
        (
            UserBuilder(collaborator_user_id, db_session, "e2e org collaborator (pool)")
            .with_e2e_test_user()
            .with_oauth_login(f"e2e_org_collaborator_{index}")
            .with_organization(
                sally_org,
                roles=[
                    ORG_COLLABORATOR,
                    VIEW_APPLICATIONS,
                    MODIFY_APPLICATIONS,
                    SUBMIT_APPLICATIONS,
                ],
            )
            .build()
        )

    # Secondary test user with organization membership, mirroring the staging test user.
    # Add agency membership so local invalid-agency failure path can be exercised.
    (
        UserBuilder(E2E_ORG_MEMBER_USER_ID, db_session, "e2e org member test user")
        .with_e2e_test_user()
        .with_organization(
            e2e_organization,
            roles=[ORG_COLLABORATOR, VIEW_APPLICATIONS, MODIFY_APPLICATIONS, SUBMIT_APPLICATIONS],
        )
        .with_agency(e2e_agency, roles=[])
        .build()
    )

    # Dedicated local user with no agency membership, used to verify
    # no-agency failure paths.
    (
        UserBuilder(E2E_NO_AGENCY_USER_ID, db_session, "e2e no-agency test user")
        .with_e2e_test_user()
        .build()
    )

    # Manager user: holds the API key the e2e orchestrator uses to request
    # tokens for any test user via POST /v1/internal/e2e-token.
    (
        UserBuilder(E2E_MANAGER_USER_ID, db_session, "e2e test user manager")
        .with_api_key(config.local_test_user_manager_api_key)
        .with_internal_role(E2E_TEST_USER_MANAGER_ROLE)
        .build()
    )
