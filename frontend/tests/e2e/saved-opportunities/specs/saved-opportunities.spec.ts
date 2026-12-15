import { expect, test } from "@playwright/test";
import playwrightEnv from "tests/e2e/playwright-env";
import { openMobileNav, waitForURLChange } from "tests/e2e/playwrightUtils";
import { VALID_TAGS } from "tests/e2e/tags";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { gotoWithRetry } from "tests/e2e/utils/common/lifecycle-utils";
import {
  deleteAllSavedOpportunities,
  ensureOpportunityIsSaved,
} from "tests/e2e/utils/saved-opportunities/save-opportunity-utils";

const { DISCOVERY, FULL_REGRESSION } = VALID_TAGS;

const { baseUrl, targetEnv } = playwrightEnv;

const SAVED_OPPORTUNITY = {
  title: "TEST-APPLY-ORG-IND-OT01",
  opportunityNumber: "TEST-APPLY-ORG-IND-ON01",
} as const;

// Empty-state copy (SavedOpportunities.noSavedCTAParagraphOne / noSavedCTAParagraphTwo)
const EMPTY_STATE_COPY = [
  "To add an opportunity to your list, use the Save button next to its title on the listing's page.",
  "Saved opportunities will be starred in your search results, but you can only save and un-save from the specific opportunity page",
] as const;

// Field label prefixes that must appear on the card regardless of environment-specific values
const CARD_FIELD_LABELS = [
  "Closing:",
  "Posted:",
  "Agency:",
  "Opportunity Number:",
  "Award Maximum:",
  "Minimum:",
  "Shared with:",
  "Saved by you",
  "Sharing Options",
] as const;

// Expected tag values for SAVED_OPPORTUNITY. The seeded opportunity is saved individually
// by the test, so its tags are known. Tag text comes from SavedOpportunityTags
// ("Shared with:"), buildSavedOpportunityTags ("Individual" / "Saved by you") and
// SearchResultsListItemStatus ("Closing: " for a posted opportunity).
const EXPECTED_TAGS = {
  sharedWithLabel: "Shared with:",
  individual: { label: "Individual", screenReaderLabel: "Saved by you" },
  statusLabel: "Closing:",
  // TEST-APPLY-ORG-IND-OT01 uses the seed default close_date (2050-01-01) in
  // build_automatic_opportunities.py. Update this if the seed default changes.
  closingDate: "January 1, 2050",
  postedLabel: "Posted:",
} as const;

// The seed defaults post_date to the run date, so only the format is asserted.
// "--" (no date) is deliberately not accepted.
const POSTED_DATE = /^[A-Z][a-z]+ \d{1,2}, \d{4}$/;

// Note: do NOT close context in afterEach - Playwright manages context lifecycle
// automatically per test. Explicitly closing it here causes session loss when
// multiple auth tests run sequentially in the same suite.
test.describe("Saved Opportunities", () => {
  // Skip non-Chrome browsers in staging
  test.beforeEach(({ page: _ }, testInfo) => {
    skipNonChromeOnStaging(testInfo);
  });

  /**
   * @scenario Unauthenticated user accessing Saved Opportunities via direct URL
   */
  test(
    "Saved opportunities page shows unauthenticated state if not logged in",
    { tag: [DISCOVERY, FULL_REGRESSION] },
    async ({ page }) => {
      // When the user navigates directly to the "/saved-opportunities" URL
      await page.goto("/saved-opportunities");

      // Then the page should display an alert heading with text "Not signed in"
      const h4 = page.locator(".usa-alert__body .usa-alert__heading");
      await expect(h4).toHaveText("Not signed in");
    },
  );

  /**
   * @scenario Logged-in user can access Saved Opportunities from the navigation menu
   * @outline viewport: desktop | mobile
   */
  test(
    "Working saved opportunities page link appears in nav when logged in",
    { tag: [DISCOVERY, FULL_REGRESSION] },
    async ({ page, context }, { project }) => {
      const isMobile = project.name.match(/[Mm]obile/);

      // Given the user is logged in
      await authenticateE2eUser(page, context, !!isMobile);

      // And the user opens the navigation menu if on mobile
      if (isMobile) {
        await openMobileNav(page);
      }

      // When the user clicks the "Workspace" dropdown button
      const dropDownButton = page.locator("#nav-dropdown-button-4");
      await expect(dropDownButton).toBeInViewport();
      await dropDownButton.click();

      // And the user clicks the "Saved opportunities" item in the Workspace dropdown
      const savedOpportunitiesNavItem = page.locator(
        "ul#Workspace li:nth-child(4)",
      );
      await expect(savedOpportunitiesNavItem).toHaveText("Saved opportunities");
      await savedOpportunitiesNavItem.click();

      // Then the URL should contain "/saved-opportunities"
      await waitForURLChange(page, (url) => !!url.match(/saved-opportunities/));

      // And the page title should be "Saved opportunities | Simpler.Grants.gov"
      const timeout = targetEnv !== "local" ? 30000 : 5000;
      await expect(page).toHaveTitle(
        "Saved opportunities | Simpler.Grants.gov",
        { timeout },
      );
    },
  );

  /**
   * @scenario Logged-in user can view a saved opportunity and navigate to its detail page.
   *           If the opportunity is not already saved, it is found via Search and saved first.
   */
  test(
    "Logged-in user can view saved opportunities and navigate to opportunity detail page",
    { tag: [DISCOVERY, FULL_REGRESSION] },
    async ({ page, context }, { project }) => {
      // This test can search for and save the opportunity first, which on Webkit
      // exceeded the default 75s local timeout.
      test.setTimeout(150_000);
      const isMobile = project.name.match(/[Mm]obile/);

      // Given the user is authenticated
      await authenticateE2eUser(page, context, !!isMobile);

      // And the user opens the navigation menu if on mobile
      if (isMobile) {
        await openMobileNav(page);
      }

      // When the user clicks the "Workspace" dropdown button
      const dropDownButton = page.locator("#nav-dropdown-button-4");
      await expect(dropDownButton).toBeInViewport();
      await dropDownButton.click();

      // And the user clicks the "Saved opportunities" item in the Workspace dropdown
      const savedOpportunitiesNavItem = page.locator(
        "ul#Workspace li:nth-child(4)",
      );
      await expect(savedOpportunitiesNavItem).toHaveText("Saved opportunities");
      await savedOpportunitiesNavItem.click();

      // Then the URL should contain "/saved-opportunities"
      await waitForURLChange(page, (url) => !!url.match(/saved-opportunities/));

      // And the opportunity is present in the saved list (saves via Search if not already saved).
      // Guarantees the page is fully settled and the opportunity link is visible before assertions.
      await ensureOpportunityIsSaved(page, SAVED_OPPORTUNITY.title);

      // *** Common assertions ***

      // And the page should not display any error states
      await expect(
        page.getByRole("heading", { name: /500|Internal Server Error/i }),
      ).not.toBeVisible();
      await expect(page.locator("body")).not.toContainText(
        "Something went wrong",
      );

      // And the saved opportunity card should be visible
      await expect(
        page.getByRole("article", { name: SAVED_OPPORTUNITY.title }),
      ).toBeVisible();

      // And the card should display the opportunity title and number
      const opportunityCard = page.getByLabel(SAVED_OPPORTUNITY.title);
      await expect(opportunityCard).toContainText(SAVED_OPPORTUNITY.title);
      await expect(opportunityCard).toContainText(
        SAVED_OPPORTUNITY.opportunityNumber,
      );

      // And all expected field labels should be present on the card (values are env-specific)
      for (const label of CARD_FIELD_LABELS) {
        await expect(opportunityCard).toContainText(label);
      }

      // When the user clicks the opportunity title link
      await page.getByRole("link", { name: SAVED_OPPORTUNITY.title }).click();

      // Then the URL should navigate to the opportunity detail page
      await waitForURLChange(
        page,
        (url) => !!url.match(/opportunity|opportunities/),
      );

      // And the detail page should not display any error states
      await expect(
        page.getByRole("heading", { name: /500|Internal Server Error/i }),
      ).not.toBeVisible();
      await expect(page.locator("body")).not.toContainText(
        "Something went wrong",
      );

      // And the opportunity detail heading should be visible
      await expect(
        page.getByRole("heading", { name: SAVED_OPPORTUNITY.title }),
      ).toBeVisible();

      // And the opportunity intro section should display the opportunity title
      await expect(page.getByTestId("opportunity-intro-content")).toContainText(
        SAVED_OPPORTUNITY.title,
      );

      // And the funding opportunity number on the detail page should match the card
      // "Opportunity Number: TEST-APPLY-ORG-IND-ON01" on the saved card corresponds to
      // "Funding opportunity number: TEST-APPLY-ORG-IND-ON01" on the detail page,
      // confirming navigation landed on the correct record.
      await expect(page.getByTestId("opportunity-intro-content")).toContainText(
        SAVED_OPPORTUNITY.opportunityNumber,
      );

      // And a "Summary" section heading should be visible
      await expect(
        page.locator("h2").filter({ hasText: "Summary" }),
      ).toBeVisible();

      // And the opportunity description content should be present
      await expect(page.getByTestId("opportunity-description")).toContainText(
        "Summary",
      );
    },
  );

  /**
   * @scenario Empty state when no saved opportunities exist
   *
   * Uses "noAgencyUser" rather than "primaryOrgAdmin" (used above), because the tests above
   * save an opportunity for primaryOrgAdmin. Any saved opportunities for noAgencyUser are
   * removed up front so the precondition does not depend on seeded state.
   */
  test(
    "Saved opportunities page shows the empty state when the user has no saved opportunities",
    { tag: [DISCOVERY, FULL_REGRESSION] },
    async ({ page, context }, { project }) => {
      const isMobile = !!project.name.match(/[Mm]obile/);
      const timeout = targetEnv !== "local" ? 30000 : 5000;

      // Given the user is logged in
      // And the user has no saved opportunities
      await authenticateE2eUser(page, context, isMobile, "noAgencyUser");
      await deleteAllSavedOpportunities(page);

      // When the user navigates directly to the "/saved-opportunities" URL
      await gotoWithRetry(page, `${baseUrl}/saved-opportunities`, {
        timeout: targetEnv !== "local" ? 300000 : 60000,
      });

      // Then the page title should be "Saved opportunities | Simpler.Grants.gov"
      await expect(page).toHaveTitle(
        "Saved opportunities | Simpler.Grants.gov",
        {
          timeout,
        },
      );

      // And the page should display the "Saved opportunities" heading
      await expect(
        page.getByRole("heading", { level: 1, name: "Saved opportunities" }),
      ).toBeVisible({ timeout });

      // And the page should display the empty state message explaining how to save an opportunity
      for (const copy of EMPTY_STATE_COPY) {
        await expect(
          page.getByText(copy),
          "Expected the empty state copy, but the saved opportunities list may be shown instead",
        ).toBeVisible({ timeout });
      }

      // And the page should display a "Start a new search" button linking to "/search"
      const startSearchCta = page.getByRole("link", {
        name: "Start a new search",
      });
      await expect(startSearchCta).toBeVisible({ timeout });
      await expect(startSearchCta).toHaveAttribute("href", "/search", {
        timeout,
      });

      // And no saved opportunity list items should be displayed
      await expect(page.getByRole("article")).toHaveCount(0);
      await expect(page.getByText("Filter by status")).not.toBeVisible();
      await expect(
        page.getByText(
          "No saved opportunities match the selected status filter.",
        ),
      ).not.toBeVisible();

      // And no error should be displayed
      await expect(page.getByText("Not signed in")).not.toBeVisible();
      await expect(
        page.getByRole("heading", { name: /500|Internal Server Error/i }),
      ).not.toBeVisible();
      await expect(page.locator("body")).not.toContainText(
        "Something went wrong",
      );
    },
  );

  /**
   * @scenario Saved items show expected tags
   *
   * Tags on a saved opportunity card are the "Closing:" status tag and the "Shared with:"
   * pills (Individual and/or organization names). Funding type is not rendered on the card.
   * Organization tags are not asserted here: sharing to an organization changes state that
   * is shared by every user in the organization.
   */
  test(
    "Saved opportunities list items show the expected tags",
    { tag: [DISCOVERY, FULL_REGRESSION] },
    async ({ page, context }, { project }) => {
      // Saving the opportunity via Search first can exceed the default timeout on Webkit.
      test.setTimeout(150_000);
      const isMobile = !!project.name.match(/[Mm]obile/);
      const timeout = targetEnv !== "local" ? 30000 : 5000;

      // Given the user is logged in
      await authenticateE2eUser(page, context, isMobile);

      // And the user has saved an opportunity with known tag values
      await gotoWithRetry(page, `${baseUrl}/saved-opportunities`, {
        timeout: targetEnv !== "local" ? 300000 : 60000,
      });
      await ensureOpportunityIsSaved(page, SAVED_OPPORTUNITY.title);

      // When the user views the Saved Opportunities page
      // Then the page should not display any error states
      await expect(
        page.getByRole("heading", { name: /500|Internal Server Error/i }),
      ).not.toBeVisible();
      await expect(page.locator("body")).not.toContainText(
        "Something went wrong",
      );

      // Wait for the saved opportunity to render before enumerating cards, because
      // locator.all() takes a snapshot and does not wait.
      const savedCard = page.getByRole("article", {
        name: SAVED_OPPORTUNITY.title,
        exact: true,
      });
      await expect(savedCard).toBeVisible({ timeout });

      // And each saved opportunity list item should display a "Shared with:" tag list
      // with at least one tag
      const cards = await page.getByRole("article").all();
      for (const card of cards) {
        const tagList = card.getByRole("list", {
          name: EXPECTED_TAGS.sharedWithLabel,
        });
        await expect(tagList).toBeVisible({ timeout });
        await expect(tagList.getByRole("listitem")).not.toHaveCount(0, {
          timeout,
        });
      }

      // And the saved opportunity should display an "Individual" tag with the text "Saved by you"
      await expect(
        savedCard.getByText(EXPECTED_TAGS.sharedWithLabel),
      ).toBeVisible({ timeout });
      const individualTag = savedCard
        .getByRole("list", { name: EXPECTED_TAGS.sharedWithLabel })
        .getByRole("listitem")
        .filter({ hasText: EXPECTED_TAGS.individual.label });
      await expect(individualTag).toHaveCount(1, { timeout });
      await expect(individualTag).toContainText(
        EXPECTED_TAGS.individual.screenReaderLabel,
        { timeout },
      );

      // And the saved opportunity should display a "Closing:" status tag with the seeded date
      const statusTerm = savedCard.locator("dt", {
        hasText: EXPECTED_TAGS.statusLabel,
      });
      await expect(statusTerm).toBeVisible({ timeout });
      await expect(
        statusTerm.locator("xpath=following-sibling::dd"),
      ).toHaveText(EXPECTED_TAGS.closingDate, { timeout });

      // And the saved opportunity should display a "Posted:" date
      const postedTerm = savedCard.locator("dt", {
        hasText: EXPECTED_TAGS.postedLabel,
      });
      await expect(postedTerm).toBeVisible({ timeout });
      await expect(
        postedTerm.locator("xpath=following-sibling::dd"),
      ).toHaveText(POSTED_DATE, { timeout });
    },
  );
});
