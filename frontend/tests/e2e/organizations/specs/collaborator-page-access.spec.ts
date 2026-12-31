/**
 * @feature Collaborator access to organization pages
 * @featureFile e2e/organizations/features/collaborator-page-access.feature
 */

import { expect, test } from "@playwright/test";
import { VALID_TAGS } from "tests/e2e/tags";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { getTestOrgId, getTestUserId } from "tests/e2e/utils/auth/test-users";
import {
  expectUnauthorized,
  gotoOrganizationPage,
} from "tests/e2e/utils/organizations/manage-permissions-utils";

const { FULL_REGRESSION } = VALID_TAGS;

const ORG_ID = getTestOrgId("collaboratorOrg");

test.describe("Collaborator access to organization pages", () => {
  // Given the user is logged in as a Collaborator without MANAGE_ORG_MEMBERS
  test.beforeEach(async ({ page, context }, testInfo) => {
    skipNonChromeOnStaging(testInfo);
    const isMobile = /mobile/i.test(testInfo.project.name);
    await authenticateE2eUser(page, context, isMobile, "orgCollaborator");
  });

  /**
   * @scenario Collaborator can view the Organization Roster
   */
  test(
    "Collaborator can view the Organization Roster",
    { tag: [FULL_REGRESSION] },
    async ({ page }) => {
      // When the user navigates to their organization's detail page
      await gotoOrganizationPage(page, ORG_ID);

      // Then the Organization Roster is shown
      await expect(
        page.getByRole("heading", { name: "Organization roster" }),
      ).toBeVisible();
      await expect(
        page.getByRole("cell", { name: "Collaborator", exact: true }).first(),
      ).toBeVisible();

      // And the Manage Users link is not shown
      await expect(
        page.getByRole("link", { name: "Manage Users" }),
      ).toHaveCount(0);
    },
  );

  /**
   * @scenario Collaborator cannot access the Active Users Roster
   */
  test(
    "Collaborator cannot access the Active Users Roster",
    { tag: [FULL_REGRESSION] },
    async ({ page }) => {
      // When the user navigates to their organization's Manage Users page
      await gotoOrganizationPage(page, ORG_ID, "/manage-users");

      // Then the unauthorized message is shown instead of the roster
      await expectUnauthorized(page);
      await expect(
        page.getByRole("heading", { name: "User roster" }),
      ).toHaveCount(0);
    },
  );

  /**
   * @scenario Collaborator cannot access the Manage Permissions page
   */
  test(
    "Collaborator cannot access the Manage Permissions page",
    { tag: [FULL_REGRESSION] },
    async ({ page }) => {
      // When the user navigates to a member's Manage Permissions page
      await gotoOrganizationPage(
        page,
        ORG_ID,
        `/manage-users/${getTestUserId("orgCollaborator")}/manage-permissions`,
      );

      // Then the unauthorized message is shown instead of the form
      await expectUnauthorized(page);
      await expect(page.getByTestId("update-permissions")).toHaveCount(0);
    },
  );
});
