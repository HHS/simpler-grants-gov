import { expect, type Page } from "@playwright/test";

import { buildFlexibleFormNameRegex } from "./form-navigation-utils";

/**
 * Answers "Submit with application?" for each optional form on the application page: "Yes"
 * for a form that matches one of `includedForms`, and "No" for the rest. The application
 * can't be submitted until every optional form has an answer.
 */
export async function chooseFormsForSubmission(
  page: Page,
  includedForms: (string | RegExp)[],
): Promise<void> {
  const matchers = includedForms.map((form) =>
    typeof form === "string" ? buildFlexibleFormNameRegex(form) : form,
  );
  const optionalRows = page
    .getByRole("row")
    .filter({ has: page.getByRole("radio") });

  for (const row of await optionalRows.all()) {
    const formName = (await row.getByRole("link").first().textContent()) ?? "";
    const answer = matchers.some((matcher) => matcher.test(formName))
      ? "Yes"
      : "No";
    const radio = row.getByRole("radio", { name: answer });
    if (await radio.isChecked()) continue;

    const saved = page.waitForResponse(
      (response) =>
        response.request().method() === "PUT" &&
        /\/api\/applications\/[^/]+\/forms\//.test(response.url()),
      { timeout: 90_000 },
    );
    await row.locator("label", { hasText: new RegExp(`^${answer}$`) }).click();
    await saved;
    await expect(radio).toBeChecked();
  }
}
