/**
 * @feature Manage a Collaborator's permissions
 * @featureFile e2e/organizations/features/collaborator-permissions.feature
 */

import {
  test as base,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { VALID_TAGS } from "tests/e2e/tags";
import {
  authenticateE2eUser,
  type E2eUserSession,
} from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import {
  expectCannotOpenApplication,
  expectCanOpenApplication,
  expectExternalLabelOnRosters,
  limitApplicationAccess,
  openManagePermissions,
  savePermissions,
  setApplicationSelected,
  setCollaboratorPermissions,
  setMarkedExternal,
  startOrganizationApplication,
} from "tests/e2e/utils/organizations/manage-permissions-utils";

const { FULL_REGRESSION } = VALID_TAGS;

type LoggedInUser = { page: Page; session: E2eUserSession };

const logIn = async (
  page: Page,
  context: BrowserContext,
  testInfo: TestInfo,
  userKey: "primaryOrgAdmin" | "pooledOrgCollaborator",
): Promise<LoggedInUser> => {
  const isMobile = /mobile/i.test(testInfo.project.name);
  const session = await authenticateE2eUser(page, context, isMobile, userKey);
  return { page, session };
};

// The admin and the Collaborator are logged in at the same time, each in their
// own browser context
const test = base.extend<{ admin: LoggedInUser; collaborator: LoggedInUser }>({
  admin: async ({ page, context }, provide, testInfo) => {
    await provide(await logIn(page, context, testInfo, "primaryOrgAdmin"));
  },
  collaborator: async ({ browser }, provide, testInfo) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await provide(
      await logIn(page, context, testInfo, "pooledOrgCollaborator"),
    );
    await context.close();
  },
});

test.describe("Manage a Collaborator's permissions", () => {
  test.beforeEach(({ page: _ }, testInfo) => {
    skipNonChromeOnStaging(testInfo);
    // Two logins and several page loads per test
    test.setTimeout(360_000);
  });

  // Leave the Collaborator with the default permissions (all applications, not
  // External), whatever the test did, so a failed run doesn't leave the shared
  // user limited for whoever uses it next
  test.afterEach(async ({ admin, collaborator }) => {
    await setCollaboratorPermissions(
      admin.session,
      collaborator.session.userId,
    );
  });

  /**
   * @scenario Collaborator with one selected application cannot open another
   */
  test(
    "Collaborator with one selected application cannot open another",
    { tag: [FULL_REGRESSION] },
    async ({ admin, collaborator }) => {
      const collaboratorId = collaborator.session.userId;

      // Given the organization has two applications
      await setCollaboratorPermissions(admin.session, collaboratorId);
      const selected = await startOrganizationApplication(admin.session);
      const other = await startOrganizationApplication(admin.session);

      // When the admin limits the Collaborator's access to the first application
      await openManagePermissions(admin.page, collaboratorId);
      await limitApplicationAccess(admin.page);
      await setApplicationSelected(admin.page, selected, true);
      await savePermissions(admin.page);

      // Then the Collaborator can open only the first application
      await expectCanOpenApplication(collaborator.page, selected);
      await expectCannotOpenApplication(collaborator.page, other);
    },
  );

  /**
   * @scenario Changing from all applications to selected applications removes access
   */
  test(
    "Changing from all applications to selected applications removes access",
    { tag: [FULL_REGRESSION] },
    async ({ admin, collaborator }) => {
      const collaboratorId = collaborator.session.userId;

      // Given the Collaborator has access to all applications and can open two of them
      await setCollaboratorPermissions(admin.session, collaboratorId);
      const kept = await startOrganizationApplication(admin.session);
      const deselected = await startOrganizationApplication(admin.session);
      await expectCanOpenApplication(collaborator.page, kept);
      await expectCanOpenApplication(collaborator.page, deselected);

      // When the admin limits the Collaborator's access to the first application
      await openManagePermissions(admin.page, collaboratorId);
      await limitApplicationAccess(admin.page);
      await setApplicationSelected(admin.page, kept, true);
      await savePermissions(admin.page);

      // Then the Collaborator can still open the first application but not the second
      await expectCanOpenApplication(collaborator.page, kept);
      await expectCannotOpenApplication(collaborator.page, deselected);
    },
  );

  /**
   * @scenario Admin removes access to a previously selected application
   */
  test(
    "Admin removes access to a previously selected application",
    { tag: [FULL_REGRESSION] },
    async ({ admin, collaborator }) => {
      const collaboratorId = collaborator.session.userId;

      // Given the Collaborator has access to two selected applications and can open both
      const kept = await startOrganizationApplication(admin.session);
      const removed = await startOrganizationApplication(admin.session);
      await setCollaboratorPermissions(admin.session, collaboratorId, {
        applications: [kept, removed],
      });
      await expectCanOpenApplication(collaborator.page, kept);
      await expectCanOpenApplication(collaborator.page, removed);

      // When the admin deselects the second application
      await openManagePermissions(admin.page, collaboratorId);
      await setApplicationSelected(admin.page, removed, false);
      await savePermissions(admin.page);

      // Then the Collaborator can still open the first application but not the second
      await expectCanOpenApplication(collaborator.page, kept);
      await expectCannotOpenApplication(collaborator.page, removed);
    },
  );

  /**
   * @scenario Marking a Collaborator External shows the label on both rosters
   * @scenario Removing the External designation removes the label from both rosters
   */
  for (const { title, isExternal } of [
    {
      title: "Marking a Collaborator External shows the label on both rosters",
      isExternal: true,
    },
    {
      title:
        "Removing the External designation removes the label from both rosters",
      isExternal: false,
    },
  ]) {
    test(title, { tag: [FULL_REGRESSION] }, async ({ admin, collaborator }) => {
      const collaboratorId = collaborator.session.userId;

      // Given the Collaborator starts with the opposite designation
      await setCollaboratorPermissions(admin.session, collaboratorId, {
        isExternal: !isExternal,
      });
      await expectExternalLabelOnRosters(
        admin.page,
        collaboratorId,
        !isExternal,
      );

      // When the admin changes the External designation
      await openManagePermissions(admin.page, collaboratorId);
      await setMarkedExternal(admin.page, isExternal);
      await savePermissions(admin.page);

      // Then both rosters match the new designation
      await expectExternalLabelOnRosters(
        admin.page,
        collaboratorId,
        isExternal,
      );
    });
  }
});
