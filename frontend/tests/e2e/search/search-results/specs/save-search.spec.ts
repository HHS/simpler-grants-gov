/**
 * @feature Save Search Button - Search Results Table
 * @scenario Saved search restores query, filters, sort order, and resets pagination
 *    Test 1: pagination resets to page 1 on reopen.
 *    Test 2: query, filters, and sort order are restored on reopen.
 *
 * @scenario Empty state when no saved searches exist
 *    Test 3: saved search - empty state
 *
 * @scenario Save a search and verify applied criteria appear in the workspace
 *    One test per example: Keyword, Agency, Status, ALN, Sort, and Query with operator
 *    (AND / OR).
 *
 */

import { expect, test } from "@playwright/test";
import playwrightEnv from "tests/e2e/playwright-env";
import {
  expectURLQueryParamValue,
  expectURLQueryParamValues,
  waitForURLContainsQueryParamValue,
  waitForURLContainsQueryParamValues,
} from "tests/e2e/playwrightUtils";
import { VALID_TAGS } from "tests/e2e/tags";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { gotoWithRetry } from "tests/e2e/utils/common/lifecycle-utils";
import {
  normalizeSavedSearchDefinition,
  SAVE_SEARCH_CRITERIA_CASES,
} from "tests/e2e/utils/search/save-search-criteria-utils";
import {
  createSavedSearchViaApi,
  deleteAllSavedSearches,
  deleteSavedSearchesByName,
  navigateToSavedSearches,
  readSavedSearchDefinition,
  runSavedSearch,
  saveCurrentSearch,
} from "tests/e2e/utils/search/save-search-utils";
import {
  ensureAccordionExpanded,
  ensureFilterDrawerOpen,
  expectCheckboxesChecked,
  toggleCheckbox,
  toggleFilterDrawer,
} from "tests/e2e/utils/search/search-filter-utils";
import {
  clickPaginationPageIfPresent,
  expectSortBy,
  fillSearchInputAndSubmit,
  getNumberOfOpportunitySearchResults,
  getSearchInput,
  selectSortBy,
  waitForSearchResultsInitialLoad,
} from "tests/e2e/utils/search/search-utils";

const { DISCOVERY, FULL_REGRESSION } = VALID_TAGS;

const { baseUrl, targetEnv } = playwrightEnv;
const GOTO_TIMEOUT = targetEnv !== "local" ? 300000 : 60000;

const sortValue = "awardCeilingDesc";

test.describe("Saved search - restores state on reopen", () => {
  test(
    "reopening a saved search resets pagination to page 1",
    { tag: [DISCOVERY, FULL_REGRESSION] },
    async ({ page, context }, testInfo) => {
      test.setTimeout(300_000);
      const isMobile = !!testInfo.project.name.match(/[Mm]obile/);
      const savedSearchName = `E2E Save Search Restore Pagination ${Date.now()}`;

      /**
       * @background
       * Given I am logged in
       */
      await authenticateE2eUser(page, context, isMobile);
      await deleteAllSavedSearches(page);

      /**
       * @given I have saved a search with a sort order, on page 2 of results
       */
      await gotoWithRetry(page, `${baseUrl}/search`, {
        timeout: GOTO_TIMEOUT,
      });
      await waitForSearchResultsInitialLoad(page);

      // On mobile, sort is accessed via the filter drawer, so open it first
      if (isMobile) {
        await ensureFilterDrawerOpen(page);
      }

      // Apply a sort order
      await selectSortBy(page, sortValue, isMobile, testInfo.project.name);
      await waitForURLContainsQueryParamValue(page, "sortby", sortValue);

      // Close the drawer on mobile so it stops intercepting clicks on the results below it
      if (isMobile) {
        await toggleFilterDrawer(page);
      }

      // Capture the result count to verify the saved search returns matching results.
      const expectedResultCount =
        await getNumberOfOpportunitySearchResults(page);

      // Start on page 2 to verify pagination resets when the saved search is reopened.
      const wentToPage2 = await clickPaginationPageIfPresent(
        page,
        2,
        "save-search.spec",
      );
      expect(
        wentToPage2,
        "Expected more than one page of results in the default catalog, " +
          "to actually exercise pagination-reset-on-reopen. If this starts " +
          "failing, the local/CI/staging seed data no longer has enough " +
          "posted/forecasted opportunities",
      ).toBe(true);

      // On mobile, scroll to top of page to ensure save button is accessible
      if (isMobile) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(300);
      }

      // Save the search and get the confirmation modal's Workspace link.
      const workspaceLink = await saveCurrentSearch(page, savedSearchName);

      /**
       * @when I reopen the saved search
       */
      await navigateToSavedSearches(page, workspaceLink);

      // Capture workspace state for diagnostics if the saved search is not found.
      const hasNoSavedSearchesMessage = await page
        .getByText("You don't have any saved queries yet.", { exact: false })
        .isVisible()
        .catch(() => false);

      console.warn("Saved search workspace state after navigation:", {
        url: page.url(),
        savedSearchName,
        hasNoSavedSearchesMessage,
      });

      // Verify the saved search is listed in the workspace.
      // Use extended timeout to allow page content to fully load
      const savedSearchListLink = page.getByRole("link", {
        name: savedSearchName,
        exact: true,
      });
      await expect(savedSearchListLink).toBeVisible({ timeout: 30000 });

      // Reopen the saved search - the list item's name link is the "Run" affordance
      await runSavedSearch(page, savedSearchName);

      /**
       * And pagination should reset to page 1
       * Note: We verified earlier (line ~100) that multiple pages exist before saving.
       * If pagination controls are not visible here, it would indicate the result count
       * changed unexpectedly - which is caught by the result count assertion below.
       * This conditional is defensive: we only assert the page 1 button if controls exist.
       */
      const currentUrl = new URL(page.url());
      expect(currentUrl.searchParams.get("page")).toBeNull();
      const currentPageButton = page
        .locator(".usa-pagination__button.usa-current")
        .first();
      if (await currentPageButton.isVisible().catch(() => false)) {
        await expect(currentPageButton).toHaveAttribute(
          "aria-label",
          /page 1/i,
        );
      }

      /**
       * And the results should match the search that was saved
       */
      const resultCountAfterReopen =
        await getNumberOfOpportunitySearchResults(page);
      expect(resultCountAfterReopen).toEqual(expectedResultCount);
    },
  );
  test(
    "reopening a saved search restores query, filters, and sort order",
    { tag: [DISCOVERY, FULL_REGRESSION] },
    async ({ page, context }, testInfo) => {
      test.setTimeout(300_000);
      const isMobile = !!testInfo.project.name.match(/[Mm]obile/);

      // "SGG" provides a small, stable, non-zero result set for verifying restoration.
      const searchTerm = "SGG";
      const statusFilter = { "status-closed": "closed" };
      const savedSearchName = `E2E Save Search Restore Criteria ${Date.now()}`;

      /**
       * @background
       * Given I am logged in
       */
      await authenticateE2eUser(page, context, isMobile);
      await deleteAllSavedSearches(page);

      /**
       * @given I have saved a search with keywords, filters, and sort order
       */
      await gotoWithRetry(page, `${baseUrl}/search`, {
        timeout: GOTO_TIMEOUT,
      });
      await waitForSearchResultsInitialLoad(page);

      // Apply a keyword
      await fillSearchInputAndSubmit(searchTerm, page, testInfo.project.name);
      await waitForURLContainsQueryParamValue(page, "query", searchTerm);

      // Apply a status filter. This is additive on top of the default
      // statuses (forecasted, posted), so it can only add matches, never
      // remove them - safe to combine with the keyword above.
      await ensureFilterDrawerOpen(page);
      await ensureAccordionExpanded(page, "Opportunity status");
      await toggleCheckbox(page, "status-closed");
      await waitForURLContainsQueryParamValues(page, "status", [
        "closed",
        "forecasted",
        "posted",
      ]);
      await waitForSearchResultsInitialLoad(page);

      // Close the drawer so it stops intercepting clicks on the results below it
      await toggleFilterDrawer(page);

      // On mobile, sort is accessed via the filter drawer, so open it first
      if (isMobile) {
        await ensureFilterDrawerOpen(page);
      }

      // Apply a sort order
      await selectSortBy(page, sortValue, isMobile, testInfo.project.name);
      await waitForURLContainsQueryParamValue(page, "sortby", sortValue);

      // Close the drawer on mobile so it stops intercepting clicks below it
      if (isMobile) {
        await toggleFilterDrawer(page);
      }

      // Capture the result count to verify the saved search returns matching results.
      const expectedResultCount =
        await getNumberOfOpportunitySearchResults(page);
      expect(
        expectedResultCount,
        `Expected at least one result for searchTerm="${searchTerm}" - if ` +
          "this starts failing, the seed data no longer includes matching " +
          "opportunities",
      ).toBeGreaterThan(0);

      // On mobile, scroll to top of page to ensure save button is accessible
      if (isMobile) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(300);
      }

      // Save the search and get the confirmation modal's Workspace link.
      const workspaceLink = await saveCurrentSearch(page, savedSearchName);

      /**
       * @when I reopen the saved search
       */
      await navigateToSavedSearches(page, workspaceLink);

      // Capture workspace state for diagnostics if the saved search is not found.
      const hasNoSavedSearchesMessage = await page
        .getByText("You don't have any saved queries yet.", { exact: false })
        .isVisible()
        .catch(() => false);

      console.warn("Saved search workspace state after navigation:", {
        url: page.url(),
        savedSearchName,
        hasNoSavedSearchesMessage,
      });

      // Verify the saved search is listed in the workspace.
      // Use extended timeout to allow page content to fully load
      const savedSearchListLink = page.getByRole("link", {
        name: savedSearchName,
        exact: true,
      });
      await expect(savedSearchListLink).toBeVisible({ timeout: 30000 });

      // Reopen the saved search - the list item's name link is the "Run" affordance
      await runSavedSearch(page, savedSearchName);

      /**
       * Then the search query should be restored
       */
      expectURLQueryParamValue(page, "query", searchTerm);
      const searchInput = getSearchInput(page);
      await expect(searchInput).toHaveValue(searchTerm, { timeout: 60000 });

      /**
       * And filters should be restored
       */
      expectURLQueryParamValues(page, "status", [
        "closed",
        "forecasted",
        "posted",
      ]);
      await ensureFilterDrawerOpen(page);
      await ensureAccordionExpanded(page, "Opportunity status");
      await expectCheckboxesChecked(page, statusFilter);

      /**
       * And sort order should be restored
       */
      expectURLQueryParamValue(page, "sortby", sortValue);
      if (isMobile) {
        await ensureFilterDrawerOpen(page);
      }
      await expectSortBy(page, sortValue, isMobile);
      if (isMobile) {
        await toggleFilterDrawer(page);
      }

      /**
       * And the results should match the search that was saved
       */
      const resultCountAfterReopen =
        await getNumberOfOpportunitySearchResults(page);
      expect(resultCountAfterReopen).toEqual(expectedResultCount);
    },
  );
});

test.describe("Saved search - applied criteria appear in the workspace", () => {
  for (const criteriaCase of SAVE_SEARCH_CRITERIA_CASES) {
    const { criteriaType, value1, operator, value2 } = criteriaCase;
    const description = [criteriaType, value1, operator, value2]
      .filter(Boolean)
      .join(" ");

    test(
      `saved search reflects the applied criteria: ${description}`,
      { tag: [DISCOVERY, FULL_REGRESSION] },
      async ({ page, context }, testInfo) => {
        test.setTimeout(300_000);
        const projectName = testInfo.project.name;
        const isMobile = !!projectName.match(/[Mm]obile/);

        // Unique per run so parallel projects/workers using the same user never collide,
        // and so cleanup removes only what this test created.
        const runId = `${Date.now()}-${testInfo.parallelIndex}`;
        const savedSearchName = `E2E Save Search - Unique ${runId}`;
        const existingSearchName = `E2E Save Search - Existing ${runId}`;

        /**
         * @given I am logged in
         */
        await authenticateE2eUser(page, context, isMobile);

        try {
          // A saved search that already exists, to check it is left unchanged
          await createSavedSearchViaApi(page, existingSearchName, {
            query: "E2E existing saved search",
          });
          await gotoWithRetry(
            page,
            `${baseUrl}/workspace/saved-search-queries`,
            {
              timeout: GOTO_TIMEOUT,
            },
          );
          const existingBefore = await readSavedSearchDefinition(
            page,
            existingSearchName,
          );

          /**
           * @and I apply the criteria on the Search page
           */
          await gotoWithRetry(page, `${baseUrl}/search`, {
            timeout: GOTO_TIMEOUT,
          });
          await waitForSearchResultsInitialLoad(page);
          await criteriaCase.apply(page, { isMobile, projectName });

          /**
           * @when I click "Save", name the search, and click "Save" in the modal
           * @then the "Name this search query" modal is displayed, a confirmation modal
           * shows "Query successfully saved" with a link to "Workspace"
           */
          const workspaceLink = await saveCurrentSearch(page, savedSearchName);

          /**
           * @when I click the "Workspace" link in the confirmation modal
           * @then I am on the Saved Search Queries page and see the new search listed
           */
          await navigateToSavedSearches(page, workspaceLink);
          await expect(
            page.getByRole("link", { name: savedSearchName, exact: true }),
          ).toBeVisible({ timeout: 30000 });

          /**
           * @and the saved search reflects the applied criteria
           */
          const savedDefinition = await readSavedSearchDefinition(
            page,
            savedSearchName,
          );
          expect(normalizeSavedSearchDefinition(savedDefinition)).toEqual(
            normalizeSavedSearchDefinition(criteriaCase.expectedDefinition),
          );

          /**
           * @and other existing saved searches remain unchanged
           */
          const existingAfter = await readSavedSearchDefinition(
            page,
            existingSearchName,
          );
          expect(existingAfter).toEqual(existingBefore);
        } finally {
          // Remove only the searches this test created
          for (const name of [savedSearchName, existingSearchName]) {
            await deleteSavedSearchesByName(page, name).catch((error) => {
              console.warn(`Could not clean up saved search "${name}":`, error);
            });
          }
        }
      },
    );
  }
});

test.describe("Saved search - empty state", () => {
  test(
    "visiting Saved Searches with no saved searches shows the empty state and a CTA",
    { tag: [DISCOVERY, FULL_REGRESSION] },
    async ({ page, context }, testInfo) => {
      const isMobile = !!testInfo.project.name.match(/[Mm]obile/);

      /**
       * @given a user with no saved searches
       *
       * Uses "noAgencyUser" rather than "primaryOrgAdmin" (used above)
       */
      await authenticateE2eUser(page, context, isMobile, "noAgencyUser");
      await deleteAllSavedSearches(page);

      /**
       * @when I visit the Saved Searches workspace
       */
      await gotoWithRetry(page, `${baseUrl}/workspace/saved-search-queries`, {
        timeout: GOTO_TIMEOUT,
      });

      /**
       * @then I should see the empty state message and a CTA to start a new search
       */
      await expect(
        page.getByText("You don't have any saved queries yet."),
      ).toBeVisible();
      await expect(
        page.getByText(
          "As you search for opportunities, save your preferred combinations",
          { exact: false },
        ),
      ).toBeVisible();

      const startSearchCta = page.getByRole("link", {
        name: "Start a new search",
      });
      await expect(startSearchCta).toBeVisible();
      await expect(startSearchCta).toHaveAttribute("href", "/search");

      /**
       * @then no errors should occur
       */
      await expect(
        page.getByText(
          "We encountered an issue while loading your saved search queries",
          { exact: false },
        ),
      ).not.toBeVisible();
    },
  );
});
