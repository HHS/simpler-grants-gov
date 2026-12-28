/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - rr-personal-data
 */

import {
  expect,
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { PREFILL_SF424_R_R_COVER_SHEET_DATA } from "tests/e2e/apply/fixtures/prefill-opportunities-data";
import {
  RR_PERSONAL_DATA_GENERATED_OPPORTUNITY_DATA,
  RR_PERSONAL_DATA_PREFILL_OPPORTUNITY_DATA,
} from "tests/e2e/apply/fixtures/rr-personal-data-data";
import {
  RR_PERSONAL_DATA_FORM_MATCHER,
  RR_PERSONAL_DATA_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/rr-personal-data-field-definitions";
import { SF424_R_R_FORM_CONFIG } from "tests/e2e/apply/fixtures/sf424-r-r-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import {
  buildFlexibleFormNameRegex,
  openForm,
} from "tests/e2e/utils/forms/form-navigation-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillFormPartial } from "tests/e2e/utils/forms/general-forms-filling";
import { saveForm } from "tests/e2e/utils/forms/save-form-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const { testOrgLabel } = playwrightEnv;
const OPPORTUNITY_URL = `/opportunity/${RR_PERSONAL_DATA_GENERATED_OPPORTUNITY_DATA.opportunityId}`;
const PREFILL_OPPORTUNITY_URL = `/opportunity/${RR_PERSONAL_DATA_PREFILL_OPPORTUNITY_DATA.opportunityId}`;

const PD_NAME_FIELDS = [
  "contacts--project_director--name--first_name",
  "contacts--project_director--name--last_name",
];

/**
 * Create an application on E2E-PREFILL-SF424RR and save the PD/PI's name on its
 * SF-424 (R&R).
 */
async function createPrefillApplication(
  page: Page,
  testInfo: TestInfo,
): Promise<void> {
  await createApplication(page, PREFILL_OPPORTUNITY_URL, testOrgLabel);
  const applicationUrl = page.url();
  const coverSheetData = PREFILL_SF424_R_R_COVER_SHEET_DATA.buildTestData(
    Date.now(),
  );
  await openForm(
    page,
    buildFlexibleFormNameRegex(SF424_R_R_FORM_CONFIG.formName),
  );
  await fillFormPartial(
    testInfo,
    page,
    SF424_R_R_FORM_CONFIG.fields,
    Object.fromEntries(PD_NAME_FIELDS.map((key) => [key, coverSheetData[key]])),
  );
  await saveForm(page, true);
  await page.goto(applicationUrl);
}

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "Research & Related Personal Data (Generated) - empty save and conflicting selections",
  { tag: [APPLY_FORMS, FULL_REGRESSION] },
  async (
    { page, context }: { page: Page; context: BrowserContext },
    testInfo: TestInfo,
  ) => {
    test.setTimeout(600_000); // 10-min timeout

    const isMobile = testInfo.project.name.match(/[Mm]obile/);

    // Given the user is logged in
    await authenticateE2eUser(page, context, !!isMobile);

    // And the user launches the URL for an opportunity with an open competition
    // When the user clicks "Start Application" in the opportunity page
    // Then the "Start a new application" modal opens
    // When the user selects the test organization in the "Who's applying" dropdown
    // And the user enters the application name
    // And the user clicks "Create Application"
    // Then a new application is created
    await createApplication(page, OPPORTUNITY_URL, testOrgLabel);
    const applicationUrl = page.url();

    // And the Application landing page loads with the "Research & Related Personal Data (Generated)" form link visible
    // And the user clicks on a form link
    // Then the form opens
    const opened = await openForm(page, RR_PERSONAL_DATA_FORM_MATCHER);
    if (!opened) {
      throw new Error(
        "Could not find or open Research & Related Personal Data (Generated) form link on the application forms page",
      );
    }

    // When the user attempts to save with required fields left empty
    await saveForm(page, true);

    // Then required field validation errors are shown on the form
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      RR_PERSONAL_DATA_REQUIRED_FIELD_ERRORS,
    );

    // When the user navigates back to the application landing page
    // Then under the "Research & Related Personal Data (Generated)" form the status shows "Some issues found. Check your entries."
    await verifyFormStatusOnApplication(
      page,
      "incomplete",
      RR_PERSONAL_DATA_FORM_MATCHER,
      applicationUrl,
    );

    // Check conflicting selections on the prefill opportunity, where the SF-424 (R&R)
    // fills in the PD/PI's name. The name fields are read-only on this form, so save
    // only the PD/PI's name on the SF-424 (R&R) first.
    await createPrefillApplication(page, testInfo);
    await openForm(page, RR_PERSONAL_DATA_FORM_MATCHER);

    // A refusal must be the only choice for that question.
    for (const [field, choice, exclusive] of [
      ["race", "Asian", "Do Not Wish to Provide"],
      ["disability_status", "Hearing", "None"],
    ]) {
      const input = page.locator(`#project_director--${field}__combobox`);
      for (const option of [choice, exclusive]) {
        await input.fill(option);
        await input.press("Enter");
      }
    }
    await saveForm(page, true);
    for (const [field, options] of [
      ["race", "“Do Not Wish to Provide”"],
      ["disability_status", "“None” or “Do Not Wish to Provide”"],
    ]) {
      const correction = `select ${options} by itself or choose other options instead.`;
      await expect(
        page.locator(`#error-for-project_director--${field}`),
      ).toContainText(correction);
      await expect(page.getByTestId("alert")).toContainText(correction);
    }
    await expect(page.getByTestId("alert")).not.toContainText(/Asian|Hearing/);
    await expect(
      page.getByText(
        /To select “Do Not Wish to Provide”, remove all other selections/,
      ),
    ).toBeVisible();
    await expect(
      page.getByText(
        /To select “None” or “Do Not Wish to Provide”, remove all other selections/,
      ),
    ).toBeVisible();

    await page.getByRole("button", { name: "Remove Asian pill" }).click();
    await page.getByRole("button", { name: "Remove Hearing pill" }).click();
    await saveForm(page);
    await verifyFormStatusAfterSave(page, "complete");
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Remove Do Not Wish to Provide pill" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Remove None pill" }),
    ).toBeVisible();
    for (const [field, value] of Object.entries(
      RR_PERSONAL_DATA_PREFILL_OPPORTUNITY_DATA.expectedPrepopulatedFields,
    )) {
      await expect(page.getByTestId(field)).toHaveValue(value);
    }
  },
);
