import playwrightEnv, { SupportedEnvs } from "tests/e2e/playwright-env";

/*
  Central map of E2E test users, keyed by a readable identifier and resolving to
  the static user id for the active target environment. Tests pass a TestUserKey
  to authenticateE2eUser to choose which seeded user to log in as.

  Each seeded user is flagged in the API seed (with_e2e_test_user grants the
  READ_TEST_USER_TOKEN privilege) so its session token can be fetched via
  POST /v1/internal/e2e-token. This file exposes the logical test-user keys
  that correspond to seeded identities prepared before the E2E tests run.
  To add a test user: seed it with a static id in api/tests/lib/seed_e2e.py,
  then add a matching entry here.
*/

export type TestUserKey =
  | "primaryOrgAdmin"
  | "orgMember"
  | "orgMemberWithAgency"
  | "noAgencyUser"
  | "orgCollaborator"
  | "orgCollaboratorPermissions";
// Organization ids used to build org-scoped URLs (e.g. the org detail page).
export type TestOrgKey = "e2eTestOrg" | "collaboratorOrg";

const targetEnv = playwrightEnv.targetEnv as SupportedEnvs;

// Local ids match api/tests/lib/seed_e2e.py + api/tests/lib/seed_orgs_and_users.py.
const LOCAL_TEST_USER_IDS: Record<TestUserKey, string> = {
  // one_org_user: ORG_ADMIN of "Sally's Soup Emporium" plus grantor
  // (OPPORTUNITY_PUBLISHER) on the E2E agency. Default user for apply-flow,
  // opportunity-creation, and saved-opportunity tests.
  primaryOrgAdmin: "f15c7491-7ebc-4f4f-8de6-3ac0594d9c63",
  // Collaborator (not admin) of "E2E Test Organization": has VIEW_ORG_MEMBERSHIP
  // but NOT MANAGE_ORG_MEMBERS. Used to assert a non-default (org-member) user
  // can log in and view their organization's detail page.
  orgMember: "a7b8c9d0-e1f2-4a3b-8c4d-5e6f7a8b9c0d",
  // Local alias for the same seeded org member with agency access.
  orgMemberWithAgency: "a7b8c9d0-e1f2-4a3b-8c4d-5e6f7a8b9c0d",
  // Authenticated user with no agency associations for the no-agency branch.
  noAgencyUser: "c0ffee00-1234-4e56-89ab-cdef01234567",
  // Collaborator in the same organization as primaryOrgAdmin, with access to all
  // applications. No test changes its permissions. Matches
  // E2E_STABLE_ORG_COLLABORATOR_USER_ID in api/tests/lib/seed_e2e.py.
  orgCollaborator: "c01ab0f0-7d2e-4f3a-8b4c-5d6e7f8a9bf0",
  // Collaborator that permission-changing tests are allowed to modify. Local runs
  // spread those tests over the per-worker pool in sharded-test-user-utils.ts,
  // of which this is one user.
  orgCollaboratorPermissions: "c01ab002-7d2e-4f3a-8b4c-5d6e7f8a9b02",
};

// Staging ids reference users provisioned directly in staging (not by the repo
// seed). The ids themselves are not secret and are committed here; they are also
// recorded in the QA handoff doc / 1Password. (The manager API key is the secret
// and stays in env config.)
const STAGING_TEST_USER_IDS: Record<TestUserKey, string> = {
  // Existing primary staging test user (was STAGING_TEST_USER_ID).
  primaryOrgAdmin: "c850d239-43bb-4ccd-9746-977ac7978b79",
  // Member of "E2E Test Organization" (see STAGING_TEST_ORG_IDS.e2eTestOrg).
  orgMember: "ba856cd5-e047-436e-9b6b-f53b4cc534cc",
  // Staging alias for the same seeded org member with agency access.
  orgMemberWithAgency: "ba856cd5-e047-436e-9b6b-f53b4cc534cc",
  // Staging user with no agency membership for the no-agency branch.
  noAgencyUser: "deadbeef-4321-4e56-89ab-cdef01234567",
  // Collaborator (simpler-grants-e2e-tester+collab01) in the same organization
  // as the staging primaryOrgAdmin. Holds the "E2E Test User" internal role,
  // which is what lets the token endpoint spoof a login for it.
  orgCollaborator: "519cd2bc-7811-49ba-8261-a0be225d58ea",
  // Collaborator (simpler-grants-e2e-tester+collab02) reserved for tests that
  // change permissions, so they never affect orgCollaborator. Also holds the
  // "E2E Test User" internal role.
  orgCollaboratorPermissions: "9b2fd734-a09b-4bca-9c5a-b6dac82286c1",
};

const LOCAL_TEST_ORG_IDS: Record<TestOrgKey, string> = {
  // "E2E Test Organization" — orgMember above is a member of this org.
  e2eTestOrg: "e5f6a7b8-c9d0-4e5f-8a0b-1c2d3e4f5061",
  // "Sally's Soup Emporium": primaryOrgAdmin and the Collaborator pool belong here.
  collaboratorOrg: "47d95649-c70d-44d9-ae78-68bf848e32f8",
};

// "E2E Test Organization" — the staging orgMember is a member (not admin) here.
// The POC navigates to this org's detail page to confirm the org-member user
// can view it.
const STAGING_TEST_ORG_IDS: Record<TestOrgKey, string> = {
  e2eTestOrg: "9c6fcfb9-029d-4b69-af43-3b41257639f5",
  // Organization shared by the staging primaryOrgAdmin and orgCollaborator.
  collaboratorOrg: "7aff8bae-ee30-4c32-a7d0-42ab19c1ebeb",
};

export const TEST_USER_IDS = {
  local: LOCAL_TEST_USER_IDS,
  staging: STAGING_TEST_USER_IDS,
  grantor1: STAGING_TEST_USER_IDS,
  grantor2: STAGING_TEST_USER_IDS,
};

export const TEST_ORG_IDS = {
  local: LOCAL_TEST_ORG_IDS,
  staging: STAGING_TEST_ORG_IDS,
  grantor1: STAGING_TEST_ORG_IDS,
  grantor2: STAGING_TEST_ORG_IDS,
};

export const getTestUserId = (key: TestUserKey): string =>
  TEST_USER_IDS[targetEnv][key];

export const getTestOrgId = (key: TestOrgKey): string =>
  TEST_ORG_IDS[targetEnv][key];
