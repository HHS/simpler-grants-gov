// =========================
// Save search: criteria helpers
// =========================
// Applies each kind of search criteria on the Search page and describes what the Saved
// Search Queries page should show for it (labels come from SavedSearches.parameterNames).

import { expect, Page } from "@playwright/test";
import {
  ensureAccordionExpanded,
  ensureFilterDrawerOpen,
  toggleFilterDrawer,
} from "tests/e2e/utils/search/search-filter-utils";
import {
  applySortOption,
  applyStatusNarrowingFilter,
} from "tests/e2e/utils/search/search-sort-utils";
import {
  fillSearchInputAndSubmit,
  waitForSearchResultsInitialLoad,
} from "tests/e2e/utils/search/search-utils";

type ApplyContext = { isMobile: boolean; projectName: string };

export type SaveSearchCriteriaCase = {
  criteriaType: string;
  value1: string;
  operator?: "AND" | "OR";
  value2?: string;
  // Applies the criteria on the Search page and waits for the URL to reflect it
  apply: (page: Page, context: ApplyContext) => Promise<void>;
  // What the saved search should display on the Saved Search Queries page
  expectedDefinition: Record<string, string>;
};

async function waitForQueryParam(
  page: Page,
  name: string,
  value: string,
): Promise<void> {
  await expect
    .poll(() => new URL(page.url()).searchParams.get(name), {
      message: `URL query param "${name}"`,
      timeout: 30000,
    })
    .toBe(value);
}

async function applyKeyword(
  page: Page,
  term: string,
  projectName: string,
): Promise<void> {
  await fillSearchInputAndSubmit(term, page, projectName);
  await waitForQueryParam(page, "query", term);
  await waitForSearchResultsInitialLoad(page);
}

/**
 * Selects the "Must include all words" (AND) or "May include any words" (OR) radio. AND is
 * the default and a default is not written to the URL, so AND is chosen by switching to OR
 * first; that way the URL (and so the saved search) carries the operator that was picked.
 */
async function applyAndOrOperator(
  page: Page,
  operator: "AND" | "OR",
): Promise<void> {
  const select = async (value: "AND" | "OR") => {
    const id = value === "AND" ? "andOr-and" : "andOr-or";
    await page.locator(`label[for="${id}"]`).click();
    await waitForQueryParam(page, "andOr", value);
  };

  if (operator === "AND") {
    await select("OR");
  }
  await select(operator);
  await waitForSearchResultsInitialLoad(page);
}

/**
 * Checks the "All <agency>" box for a top-level agency in the filter drawer, which sets the
 * topLevelAgency param, then closes the drawer.
 */
async function applyTopLevelAgency(
  page: Page,
  agencyName: string,
): Promise<void> {
  await ensureFilterDrawerOpen(page);
  await ensureAccordionExpanded(page, "Agency");

  const escapedName = agencyName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const allAgencyLabel = page
    .locator("label:visible", {
      hasText: new RegExp(`^\\s*All ${escapedName}\\s*$`),
    })
    .first();
  await expect(
    allAgencyLabel,
    `Expected an "All ${agencyName}" option in the Agency filter`,
  ).toBeVisible({ timeout: 60000 });
  await allAgencyLabel.click({ force: true });

  await expect
    .poll(() => new URL(page.url()).searchParams.get("topLevelAgency"), {
      message: "URL query param topLevelAgency",
      timeout: 30000,
    })
    .toBeTruthy();
  await waitForSearchResultsInitialLoad(page);
  await toggleFilterDrawer(page);
}

export const SAVE_SEARCH_CRITERIA_CASES: SaveSearchCriteriaCase[] = [
  {
    criteriaType: "Keyword",
    value1: "health equity",
    apply: (page, { projectName }) =>
      applyKeyword(page, "health equity", projectName),
    expectedDefinition: { "Search terms": "health equity" },
  },
  {
    criteriaType: "Agency",
    value1: "Department of Health and Human Services",
    apply: (page) =>
      applyTopLevelAgency(page, "Department of Health and Human Services"),
    expectedDefinition: {
      "Top level agency": "Department of Health and Human Services",
    },
  },
  {
    // "Open" is the label for the `posted` status. Forecasted is also on by default, so it
    // is unchecked to leave Open as the only status.
    criteriaType: "Status",
    value1: "Open",
    apply: async (page) => {
      await applyStatusNarrowingFilter(page);
    },
    expectedDefinition: { Status: "Open" },
  },
  {
    // There is no ALN filter on the Search page; an ALN is entered as a search term.
    criteriaType: "ALN",
    value1: "93.847",
    apply: (page, { projectName }) => applyKeyword(page, "93.847", projectName),
    expectedDefinition: { "Search terms": "93.847" },
  },
  {
    // The feature calls this "Closing date: soonest first"; the option is labelled
    // "Close date (Soonest)" (value closeDateAsc).
    criteriaType: "Sort",
    value1: "Closing date: soonest first",
    apply: (page, { isMobile, projectName }) =>
      applySortOption(page, "closeDateAsc", isMobile, projectName),
    expectedDefinition: { "Sort by": "Close date (Soonest)" },
  },
  {
    criteriaType: "Query with operator",
    value1: "health",
    operator: "AND",
    value2: "equity",
    apply: async (page, { projectName }) => {
      await applyKeyword(page, "health equity", projectName);
      await applyAndOrOperator(page, "AND");
    },
    expectedDefinition: {
      "Search terms": "health equity",
      "Query and/or operator": "AND",
    },
  },
  {
    criteriaType: "Query with operator",
    value1: "mental",
    operator: "OR",
    value2: "substance use",
    apply: async (page, { projectName }) => {
      await applyKeyword(page, "mental substance use", projectName);
      await applyAndOrOperator(page, "OR");
    },
    expectedDefinition: {
      "Search terms": "mental substance use",
      "Query and/or operator": "OR",
    },
  },
];
