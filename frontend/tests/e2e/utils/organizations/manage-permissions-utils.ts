import { expect, type Locator, type Page } from "@playwright/test";
import {
  APPLICATION_ACCESS_ROLE_IDS,
  COLLABORATOR_GRANULAR_ROLE_IDS,
  ORG_COLLABORATOR_ROLE_ID,
  SUBMIT_APPLICATIONS_ROLE_ID,
} from "src/constants/roles";
import playwrightEnv from "tests/e2e/playwright-env";
import { type E2eUserSession } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { getTestOrgId } from "tests/e2e/utils/auth/test-users";
import { gotoWithRetry } from "tests/e2e/utils/common/lifecycle-utils";
import { buildUniqueTestId } from "tests/e2e/utils/common/unique-test-id-utils";
import { loadOpportunityConfig } from "tests/e2e/utils/submission/load-opportunity-config";

const { apiUrl } = playwrightEnv;

// The organization that the admin and the Collaborators belong to
export const COLLABORATOR_ORG_ID = getTestOrgId("collaboratorOrg");

// Applications are started on this single-form opportunity, which has the same id in
// the local and staging seeds. Competition ids are generated for each environment, so
// the competition is looked up when first needed.
const { opportunityId } = loadOpportunityConfig("E2E-SF424B-ORG-IND-01");

let organizationCompetitionId: string | undefined;

async function getOrganizationCompetitionId({
  token,
}: E2eUserSession): Promise<string> {
  if (organizationCompetitionId) return organizationCompetitionId;

  const response = await fetch(`${apiUrl}/v1/opportunities/${opportunityId}`, {
    headers: { "X-SGG-Token": token },
  });
  if (!response.ok) {
    throw new Error(
      `GET opportunity ${opportunityId} failed: ${response.status} ${await response.text()}`,
    );
  }
  const { data } = (await response.json()) as {
    data: {
      competitions: {
        competition_id: string;
        is_open: boolean;
        open_to_applicants: string[];
      }[];
    };
  };
  const competition = data.competitions.find(
    ({ is_open, open_to_applicants }) =>
      is_open && open_to_applicants.includes("organization"),
  );
  if (!competition) {
    throw new Error(
      `Opportunity ${opportunityId} has no open competition for organizations`,
    );
  }
  organizationCompetitionId = competition.competition_id;
  return organizationCompetitionId;
}

export type TestApplication = { id: string; name: string };

const callApi = async (
  { token }: E2eUserSession,
  method: "POST" | "PUT",
  path: string,
  body: object,
): Promise<unknown> => {
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers: { "X-SGG-Token": token, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(
      `${method} ${path} failed: ${response.status} ${await response.text()}`,
    );
  }
  return response.json();
};

/** Starts an application for the Collaborator organization through the API. */
export async function startOrganizationApplication(
  admin: E2eUserSession,
): Promise<TestApplication> {
  const name = buildUniqueTestId("TEST-COLLABORATOR-APP");
  const { data } = (await callApi(admin, "POST", "/alpha/applications/start", {
    competition_id: await getOrganizationCompetitionId(admin),
    organization_id: COLLABORATOR_ORG_ID,
    application_name: name,
  })) as { data: { application_id: string } };
  return { id: data.application_id, name };
}

/**
 * Sets a Collaborator's permissions through the API, replacing whatever an
 * earlier test left behind. Omit `applications` for access to all applications.
 */
export async function setCollaboratorPermissions(
  admin: E2eUserSession,
  collaboratorId: string,
  {
    applications,
    isExternal = false,
  }: { applications?: TestApplication[]; isExternal?: boolean } = {},
): Promise<void> {
  await callApi(
    admin,
    "PUT",
    `/v1/organizations/${COLLABORATOR_ORG_ID}/users/${collaboratorId}`,
    {
      role_ids: applications
        ? [ORG_COLLABORATOR_ROLE_ID, SUBMIT_APPLICATIONS_ROLE_ID]
        : [ORG_COLLABORATOR_ROLE_ID, ...COLLABORATOR_GRANULAR_ROLE_IDS],
      individual_application_roles: (applications ?? []).map(({ id }) => ({
        application_id: id,
        role_ids: APPLICATION_ACCESS_ROLE_IDS,
      })),
      is_external: isExternal,
    },
  );
}

/** Opens an organization page with the External Collaborators feature flag on. */
export async function gotoOrganizationPage(
  page: Page,
  organizationId: string,
  subPath = "",
): Promise<void> {
  await gotoWithRetry(
    page,
    `/workspace/organizations/${organizationId}${subPath}?_ff=enableExternalCollaborators:true`,
    { waitUntil: "domcontentloaded" },
  );
}

const HYDRATION_TIMEOUT = 90_000;

/** Opens the Manage Permissions page for a Collaborator, ready for input. */
export async function openManagePermissions(
  page: Page,
  collaboratorId: string,
): Promise<void> {
  await gotoOrganizationPage(
    page,
    COLLABORATOR_ORG_ID,
    `/manage-users/${collaboratorId}/manage-permissions`,
  );
  const saveButton = page.getByTestId("save-permission-updates");
  // Staging can take a minute to render and hydrate this page.
  await expect(saveButton).toBeVisible({ timeout: HYDRATION_TIMEOUT });
  // The server-rendered form accepts clicks before React hydrates, but those
  // changes never reach the form's state. React adds this key on hydration.
  await expect
    .poll(
      () =>
        saveButton.evaluate((element) =>
          Object.keys(element).some((key) => key.startsWith("__reactProps")),
        ),
      { timeout: HYDRATION_TIMEOUT },
    )
    .toBe(true);
}

// USWDS visually hides radio and checkbox inputs, so click the label instead
const setChecked = async (page: Page, inputId: string, checked: boolean) => {
  const input = page.locator(`[id="${inputId}"]`);
  await expect(input).toBeEnabled();
  if ((await input.isChecked()) !== checked) {
    await page.locator(`label[for="${inputId}"]`).click();
  }
  await expect(input).toBeChecked({ checked });
};

export const limitApplicationAccess = (page: Page) =>
  setChecked(page, "application-access-selected", true);

export const setApplicationSelected = (
  page: Page,
  { id }: TestApplication,
  selected: boolean,
) => setChecked(page, `application-${id}`, selected);

export const setMarkedExternal = (page: Page, isExternal: boolean) =>
  setChecked(page, "mark-user-external", isExternal);

/** Saves the form, confirms the dialog and waits for the success message. */
export async function savePermissions(page: Page): Promise<void> {
  await page.getByTestId("save-permission-updates").click();
  await page.getByTestId("confirm-permission-updates").click();
  await expect(page.getByTestId("save-permissions-success")).toBeVisible({
    timeout: 15_000,
  });
}

const gotoApplication = (page: Page, { id }: TestApplication) =>
  gotoWithRetry(page, `/workspace/applications/${id}`, {
    waitUntil: "domcontentloaded",
  });

const getUnauthorizedHeading = (page: Page): Locator =>
  page.getByRole("heading", { name: "Unauthorized" });

export async function expectUnauthorized(page: Page): Promise<void> {
  await expect(getUnauthorizedHeading(page)).toBeVisible();
}

export async function expectCanOpenApplication(
  page: Page,
  application: TestApplication,
): Promise<void> {
  await gotoApplication(page, application);
  await expect(
    page.getByRole("heading", { name: application.name }),
  ).toBeVisible();
  await expect(getUnauthorizedHeading(page)).toHaveCount(0);
}

export async function expectCannotOpenApplication(
  page: Page,
  application: TestApplication,
): Promise<void> {
  await gotoApplication(page, application);
  await expectUnauthorized(page);
  await expect(
    page.getByRole("heading", { name: application.name }),
  ).toHaveCount(0);
}

/**
 * Checks whether a Collaborator has the External label on the Active Users
 * Roster (Manage Users page) and the Organization Roster (organization page).
 */
export async function expectExternalLabelOnRosters(
  page: Page,
  collaboratorId: string,
  isLabelled: boolean,
): Promise<void> {
  const labelCount = isLabelled ? 1 : 0;

  await gotoOrganizationPage(page, COLLABORATOR_ORG_ID, "/manage-users");
  const activeUsersRow = page.getByRole("row").filter({
    has: page.getByTestId(`manage-permissions-link-${collaboratorId}`),
  });
  await expect(activeUsersRow).toBeVisible();
  await expect(
    activeUsersRow.getByText("External", { exact: true }),
  ).toHaveCount(labelCount);

  // The Organization Roster has no user ids, so match its row by email
  const email = (
    await activeUsersRow.getByTestId(/^responsive-data-\d+-0$/).innerText()
  ).trim();
  expect(email).toContain("@");

  await gotoOrganizationPage(page, COLLABORATOR_ORG_ID);
  const organizationRow = page.getByRole("row").filter({
    has: page.getByRole("cell", { name: email, exact: true }),
  });
  await expect(organizationRow).toBeVisible();
  await expect(
    organizationRow.getByRole("cell", { name: "External", exact: true }),
  ).toHaveCount(labelCount);
}
