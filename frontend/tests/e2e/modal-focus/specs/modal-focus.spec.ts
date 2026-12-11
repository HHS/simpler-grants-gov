/**
 * @feature Modal focus management
 * @featureFile e2e/modal-focus/features/modal-focus.feature
 * @scenario Authentication dialog
 * @scenario Form dialog
 * @scenario Destructive confirmation dialog
 */

import { expect, test, type Locator, type Page } from "@playwright/test";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { deleteSavedSearchesByName } from "tests/e2e/utils/search/save-search-utils";

const { DISCOVERY, FULL_REGRESSION } = VALID_TAGS;
const { targetEnv } = playwrightEnv;

const TIMEOUT = targetEnv === "local" ? 30000 : 120000;

const expectFocusTrappedInDialog = async (
  page: Page,
  dialog: Locator,
  key: "Tab" | "Shift+Tab",
) => {
  for (let press = 0; press < 6; press += 1) {
    await page.keyboard.press(key);
    await expect(dialog.locator(":focus")).toHaveCount(1);
  }
};

// openers only control their dialog once the page has hydrated
const expectOpenerReady = async (opener: Locator) => {
  await expect(opener).toHaveAttribute("aria-controls", /.+/, {
    timeout: TIMEOUT,
  });
};

test.describe("Modal focus management", () => {
  test.skip(
    ({ isMobile }) => isMobile,
    "Keyboard focus behaviour is covered on desktop; mobile is validated manually",
  );
  test.skip(
    ({ browserName }) => targetEnv === "local" && browserName === "webkit",
    "WebKit applies the app's CSP upgrade-insecure-requests to http://localhost, so the page's scripts never load locally",
  );

  test(
    "authentication dialog opens on the sign in link and returns focus on Escape",
    { tag: [FULL_REGRESSION, DISCOVERY] },
    async ({ page }) => {
      await page.goto("/search", { waitUntil: "domcontentloaded" });

      const saveButton = page
        .getByRole("button", { name: "Save opportunity" })
        .first();
      await expectOpenerReady(saveButton);
      await saveButton.focus();
      await page.keyboard.press("Enter");

      const dialog = page.getByRole("dialog", {
        name: "Sign in to save this opportunity",
      });
      await expect(dialog.getByRole("heading").first()).toBeVisible();
      await expect(
        dialog.getByRole("link", { name: "Sign in with Login.gov" }),
      ).toBeFocused();

      await expectFocusTrappedInDialog(page, dialog, "Tab");
      await expectFocusTrappedInDialog(page, dialog, "Shift+Tab");

      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(saveButton).toBeFocused();
    },
  );

  test(
    "form dialog opens on its first field and returns focus on Escape",
    { tag: [FULL_REGRESSION, DISCOVERY] },
    async ({ page, context }) => {
      await authenticateE2eUser(page, context, false);
      await page.goto("/search", { waitUntil: "domcontentloaded" });

      const openSaveSearch = page.getByTestId("open-save-search-modal-button");
      await expectOpenerReady(openSaveSearch);
      await openSaveSearch.focus();
      await page.keyboard.press("Enter");

      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("heading").first()).toBeVisible();
      await expect(
        dialog.getByRole("textbox", { name: /^Name/ }),
      ).toBeFocused();

      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(openSaveSearch).toBeFocused();
    },
  );

  test(
    "destructive dialog opens on Cancel and keeps focus while the delete is pending",
    { tag: [FULL_REGRESSION, DISCOVERY] },
    async ({ page, context }) => {
      await authenticateE2eUser(page, context, false);
      const savedSearchName = `E2E modal focus ${Date.now()}`;
      const createResponse = await page.request.post(
        "/api/user/saved-searches",
        { data: { name: savedSearchName } },
      );
      expect(createResponse.ok()).toBe(true);
      const { id: savedSearchId } = (await createResponse.json()) as {
        id: string;
      };

      try {
        await page.goto("/workspace/saved-search-queries", {
          waitUntil: "domcontentloaded",
        });
        const openDelete = page.getByTestId(
          `open-delete-saved-search-modal-button-${savedSearchId}`,
        );
        await expectOpenerReady(openDelete);

        await openDelete.focus();
        await page.keyboard.press("Enter");
        const dialog = page.getByRole("dialog", {
          name: "Delete saved query?",
        });
        await expect(dialog.getByRole("heading").first()).toBeVisible();
        const cancelButton = dialog.getByRole("button", { name: "Cancel" });
        await expect(cancelButton).toBeFocused();
        await expectFocusTrappedInDialog(page, dialog, "Tab");
        await expectFocusTrappedInDialog(page, dialog, "Shift+Tab");

        await cancelButton.focus();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect(openDelete).toBeFocused();
        await expect(
          page.getByRole("link", { name: savedSearchName }),
        ).toBeVisible();

        const deleteRequests: string[] = [];
        let releaseDelete: () => void = () => undefined;
        const deleteHeld = new Promise<void>((resolve) => {
          releaseDelete = resolve;
        });
        await page.route("**/api/user/saved-searches", async (route) => {
          if (route.request().method() !== "DELETE") {
            await route.continue();
            return;
          }
          deleteRequests.push(route.request().url());
          await deleteHeld;
          await route.continue();
        });

        await page.keyboard.press("Enter");
        await expect(dialog.getByRole("heading").first()).toBeVisible();
        await expect(cancelButton).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        const deleteButton = dialog.getByRole("button", {
          name: "Yes, delete",
        });
        await expect(deleteButton).toBeFocused();
        await page.keyboard.press("Enter");

        const pendingButton = dialog.getByRole("button", { name: "Deleting" });
        await expect(pendingButton).toBeFocused();
        await expect(pendingButton).toHaveAttribute("aria-disabled", "true");
        await expect(dialog.getByRole("status")).toHaveText("Deleting");

        await expect(cancelButton).toBeDisabled();
        await page.keyboard.press("Enter");

        releaseDelete();
        await expect(openDelete).toHaveCount(0, { timeout: TIMEOUT });
        await expect(
          page.getByRole("link", { name: savedSearchName }),
        ).toHaveCount(0);
        expect(deleteRequests).toHaveLength(1);
      } finally {
        await page.unrouteAll({ behavior: "ignoreErrors" });
        await deleteSavedSearchesByName(page, savedSearchName);
      }
    },
  );
});
