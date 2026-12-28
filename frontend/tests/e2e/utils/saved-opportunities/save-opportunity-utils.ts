import { expect, type Page } from "@playwright/test";
import playwrightEnv from "tests/e2e/playwright-env";
import { type E2eUserSession } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";

const { apiUrl, targetEnv } = playwrightEnv;

/**
 * Asserts that the Saved Opportunities page is fully rendered, the opportunity
 * link is visible, and the opportunity is saved by the current user (its card
 * shows the "Individual" tag with the "Saved by you" screen reader text).
 * Called after the "newly saved" path to confirm the page has settled before
 * returning to the caller.
 *
 * @param page  - Playwright Page instance
 * @param title - Exact opportunity title expected to be visible
 */

async function assertSavedOpportunitiesPageReady(
  page: Page,

  title: string,
): Promise<void> {
  const timeout = targetEnv !== "local" ? 30000 : 5000;

  await expect(page).toHaveTitle("Saved opportunities | Simpler.Grants.gov", {
    timeout,
  });

  await expect(page.getByRole("link", { name: title })).toBeVisible({
    timeout,
  });

  // An opportunity can be listed because it was shared to the user's
  // organization without the user saving it, so the link alone is not enough.
  await expect(
    page
      .getByRole("article", { name: title, exact: true })
      .getByText("Saved by you"),
  ).toBeAttached({ timeout });
}

/**
* Navigates to the Search page, searches for an opportunity by title,
* opens its detail page, and saves it via the save button.
* Waits for the save button to confirm the save completed before navigating.
* Returns to the Saved Opportunities page on completion.
*
* @param page  - Playwright Page instance
* @param title - Exact opportunity title to search for (e.g. "TEST-APPLY-ORG-IND-OT01")

*/

export async function saveOpportunityViaSearch(
  page: Page,

  title: string,
): Promise<void> {
  // Navigate directly to Search - avoids mobile hamburger nav state

  await page.goto("/search");
  await page.waitForURL(/\/search/);

  // Search for the opportunity by title
  const searchBox = page.getByRole("searchbox", {
    name: /Tip: Use a minus sign to/,
  });

  await searchBox.click();

  await searchBox.fill(title);

  await page.getByRole("button", { name: "Search", exact: true }).click();

  // Open the opportunity detail page from search results
  // On Webkit the click can land before results are hydrated and is silently
  // ignored, so retry the click until we actually land on the detail page.
  const resultLink = page.getByRole("link", { name: title }).first();
  await expect(async () => {
    if (!/\/opportunity\//.test(page.url())) {
      await resultLink.click({ timeout: 5000 });
    }
    await page.waitForURL(/\/opportunity\//, { timeout: 8000 });
  }).toPass({ timeout: 60_000, intervals: [500, 1000, 2000, 3000] });

  // Save the opportunity via the save button
  // Webkit can ignore a click made before hydration, so re-click only while the
  // button still shows the unsaved state (never toggles an already-saved item).
  const saveButton = page.getByTestId("simpler-save-button");
  await expect(async () => {
    const text = (await saveButton.textContent()) ?? "";
    if (!/saved/i.test(text)) {
      await saveButton.click({ timeout: 5000 });
    }
    await expect(saveButton).toContainText(/saved/i, { timeout: 5000 });
  }).toPass({ timeout: 60_000, intervals: [500, 1000, 2000, 3000] });

  // Return to Saved Opportunities via direct navigation - avoids mobile nav state
  await page.goto("/saved-opportunities");
  await page.waitForURL(/saved-opportunities/);

  // Confirm the page has settled and the opportunity link is visible
  await assertSavedOpportunitiesPageReady(page, title);
}

/**
 * Ensures an opportunity is saved in the user's workspace before assertions run.
 * - If already saved: verifies the page is settled and ready
 * - If not saved: searches for it, saves it, then returns to Saved Opportunities
 *
 * Precondition: page must already be on the Saved Opportunities URL.
 *
 * @param page  - Playwright Page instance
 * @param title - Exact opportunity title to check/save
 */

export async function ensureOpportunityIsSaved(
  page: Page,

  title: string,
): Promise<void> {
  const timeout = targetEnv !== "local" ? 30000 : 5000;

  await expect(page).toHaveTitle("Saved opportunities | Simpler.Grants.gov", {
    timeout,
  });

  // Check for the "Saved by you" tag, not just the link: the opportunity may be
  // listed because it was shared to an organization, not saved by this user.
  let isAlreadySaved = false;
  try {
    await expect(
      page
        .getByRole("article", { name: title, exact: true })
        .getByText("Saved by you"),
    ).toBeAttached({ timeout: 3000 });
    isAlreadySaved = true;
  } catch {
    isAlreadySaved = false;
  }

  if (!isAlreadySaved) {
    await saveOpportunityViaSearch(page, title);
  } else {
    await assertSavedOpportunitiesPageReady(page, title);
  }
}

/**
 * Un-saves every opportunity saved by the currently-authenticated user.
 *
 * There is no list route for saved opportunities, so the opportunity IDs are read
 * from the card links on the Saved Opportunities page and each is removed via
 * DELETE /api/user/saved-opportunities. Repeats until the page shows no cards.
 *
 * Only removes opportunities saved by the user themselves. Opportunities shared
 * to an organization are not removed and will hit the retry limit below.
 *
 * @param page - Playwright Page instance (already authenticated)
 */
export async function deleteAllSavedOpportunities(page: Page): Promise<void> {
  for (let guard = 0; guard < 20; guard += 1) {
    await page.goto("/saved-opportunities");

    const hrefs = await page
      .locator('article a[href^="/opportunity/"]')
      .evaluateAll((links) =>
        links.map((link) => link.getAttribute("href") ?? ""),
      );
    const opportunityIds = [
      ...new Set(hrefs.map((href) => href.replace("/opportunity/", ""))),
    ].filter(Boolean);

    if (opportunityIds.length === 0) {
      return;
    }

    for (const opportunityId of opportunityIds) {
      const deleteResponse = await page.request.delete(
        "/api/user/saved-opportunities",
        { data: { opportunityId } },
      );
      if (!deleteResponse.ok()) {
        throw new Error(
          `Failed to un-save opportunity ${opportunityId} during cleanup: ` +
            `${deleteResponse.status()}`,
        );
      }
    }
  }

  throw new Error(
    "deleteAllSavedOpportunities: exceeded retry limit - saved opportunities " +
      "may be shared to an organization or being created faster than this cleans them up",
  );
}

/**
 * Ensures an opportunity is saved to one of the user's organizations, without the user
 * saving it themselves.
 *
 * Calls the backend API as the logged-in user: finds the organization by its legal business
 * name, then POST /v1/organizations/:organization_id/saved-opportunities. The save is
 * idempotent, so it is safe to call from several tests or workers at once. The organization
 * save is intentionally not removed afterwards: every user in the organization sees it, so
 * deleting it would race with other workers that are asserting on it.
 *
 * Requires the user to have the MODIFY_ORG_SAVED_OPPORTUNITIES privilege (org admins do).
 *
 * @param session          - userId and token returned by authenticateE2eUser
 * @param opportunityId    - Id of the opportunity to save to the organization
 * @param organizationName - Legal business name of the organization (e.g. testOrgLabel)
 * @returns the id of the organization the opportunity was saved to
 */
export async function ensureOpportunitySavedToOrganization(
  { userId, token }: E2eUserSession,
  opportunityId: string,
  organizationName: string,
): Promise<string> {
  const headers = { "X-SGG-Token": token, "Content-Type": "application/json" };

  const organizationsResponse = await fetch(
    `${apiUrl}/v1/users/${userId}/organizations`,
    { headers },
  );
  if (!organizationsResponse.ok) {
    throw new Error(
      `Failed to fetch organizations for user ${userId}: ${organizationsResponse.status}`,
    );
  }
  const { data: organizations } = (await organizationsResponse.json()) as {
    data: {
      organization_id: string;
      sam_gov_entity?: { legal_business_name?: string | null } | null;
    }[];
  };
  const organization = organizations.find(
    (candidate) =>
      candidate.sam_gov_entity?.legal_business_name?.trim() ===
      organizationName,
  );
  if (!organization) {
    throw new Error(
      `User ${userId} does not belong to an organization named "${organizationName}"`,
    );
  }

  const saveResponse = await fetch(
    `${apiUrl}/v1/organizations/${organization.organization_id}/saved-opportunities`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({ opportunity_id: opportunityId }),
    },
  );
  if (!saveResponse.ok) {
    throw new Error(
      `Failed to save opportunity ${opportunityId} to organization ` +
        `${organization.organization_id}: ${saveResponse.status} ${await saveResponse.text()}`,
    );
  }

  return organization.organization_id;
}
