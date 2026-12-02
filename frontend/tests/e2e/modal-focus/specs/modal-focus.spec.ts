/**
 * @feature Modal focus management
 * @featureFile e2e/modal-focus/features/modal-focus.feature
 * @scenario Authentication dialog
 * @scenario Form dialog
 * @scenario Destructive confirmation dialog
 *
 * Focus handling depends on real layout (focus-trap decides what is tabbable
 * from rendered styles), so it is covered here rather than in Jest.
 */

import { expect, test, type Locator, type Page } from "@playwright/test";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { deleteSavedSearchesByName } from "tests/e2e/utils/search/save-search-utils";

const { DISCOVERY, FULL_REGRESSION } = VALID_TAGS;
const { targetEnv } = playwrightEnv;

const TIMEOUT = targetEnv === "local" ? 30000 : 120000;

// Presses Tab (or Shift+Tab) repeatedly and checks focus never leaves the dialog.
// Enough presses to wrap around every control in these dialogs at least once.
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

// The server renders openers as plain buttons; once the page hydrates they
// control their dialog. Waiting for that avoids pressing a button that does
// nothing yet.
const expectOpenerReady = async (opener: Locator) => {
  await expect(opener).toHaveAttribute("aria-controls", /.+/, {
    timeout: TIMEOUT,
  });
};

// The dialog wrapper has no layout box of its own, so check its heading is shown.
const expectDialogShown = async (dialog: Locator) => {
  await expect(dialog.getByRole("heading").first()).toBeVisible();
};

// Closed dialogs are hidden from assistive technology, so none should be found.
const expectNoOpenDialog = async (page: Page) => {
  await expect(page.getByRole("dialog")).toHaveCount(0);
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

      // signed out, saving an opportunity asks the user to sign in first
      const saveButton = page
        .getByRole("button", { name: "Save opportunity" })
        .first();
      await expectOpenerReady(saveButton);
      await saveButton.focus();
      await page.keyboard.press("Enter");

      const dialog = page.getByRole("dialog", {
        name: "Sign in to save this opportunity",
      });
      await expectDialogShown(dialog);
      await expect(
        dialog.getByRole("link", { name: "Sign in with Login.gov" }),
      ).toBeFocused();

      await expectFocusTrappedInDialog(page, dialog, "Tab");
      await expectFocusTrappedInDialog(page, dialog, "Shift+Tab");

      await page.keyboard.press("Escape");
      await expectNoOpenDialog(page);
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
      await expectDialogShown(dialog);
      await expect(
        dialog.getByRole("textbox", { name: /^Name/ }),
      ).toBeFocused();

      await page.keyboard.press("Escape");
      await expectNoOpenDialog(page);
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

        // opens on the least destructive action
        await openDelete.focus();
        await page.keyboard.press("Enter");
        const dialog = page.getByRole("dialog", {
          name: "Delete saved query?",
        });
        await expectDialogShown(dialog);
        const cancelButton = dialog.getByRole("button", { name: "Cancel" });
        await expect(cancelButton).toBeFocused();
        await expectFocusTrappedInDialog(page, dialog, "Tab");
        await expectFocusTrappedInDialog(page, dialog, "Shift+Tab");

        // Enter on Cancel only cancels
        await cancelButton.focus();
        await page.keyboard.press("Enter");
        await expectNoOpenDialog(page);
        await expect(openDelete).toBeFocused();
        await expect(
          page.getByRole("link", { name: savedSearchName }),
        ).toBeVisible();

        // hold the delete request open so the pending state can be checked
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
        await expectDialogShown(dialog);
        // initial focus is applied after the dialog renders, so wait for it
        await expect(cancelButton).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        const deleteButton = dialog.getByRole("button", {
          name: "Yes, delete",
        });
        await expect(deleteButton).toBeFocused();
        await page.keyboard.press("Enter");

        // the same button keeps focus and is marked busy
        const pendingButton = dialog.getByRole("button", { name: "Deleting" });
        await expect(pendingButton).toBeFocused();
        await expect(pendingButton).toHaveAttribute("aria-disabled", "true");
        await expect(dialog.getByRole("status")).toHaveText("Deleting");

        // the request cannot be cancelled, so the dialog cannot be dismissed
        // and pressing again does not send a second request
        await expect(
          dialog.getByRole("button", { name: "Close this window" }),
        ).toHaveCount(0);
        await expect(cancelButton).toBeDisabled();
        await page.keyboard.press("Escape");
        await page.keyboard.press("Enter");
        await expectDialogShown(dialog);

        releaseDelete();
        // the delete dialog currently reuses the edit dialog's success text
        await expect(
          page.getByRole("heading", { name: "Query successfully updated" }),
        ).toBeVisible({ timeout: TIMEOUT });
        // checked once the delete has finished, so a duplicate request would
        // already have reached the route handler
        expect(deleteRequests).toHaveLength(1);
      } finally {
        await page.unrouteAll({ behavior: "ignoreErrors" });
        await deleteSavedSearchesByName(page, savedSearchName);
      }
    },
  );
});
