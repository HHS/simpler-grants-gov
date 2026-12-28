/**
 * @feature Apply - Application Form Happy Path
 * @featureFile e2e/apply/forms/happy-path/features/happy-path-forms.feature
 * @scenario Application form completion happy path - Research & Related Personal Data (Generated)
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
  RR_PERSONAL_DATA_CO_DIRECTORS,
  RR_PERSONAL_DATA_PREFILL_OPPORTUNITY_DATA,
} from "tests/e2e/apply/fixtures/rr-personal-data-data";
import { RR_PERSONAL_DATA_FORM_CONFIG } from "tests/e2e/apply/fixtures/rr-personal-data-field-definitions";
import { SF424_R_R_FORM_CONFIG } from "tests/e2e/apply/fixtures/sf424-r-r-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import { verifyFormStatusAfterSave } from "tests/e2e/utils/forms/verify-form-status-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const { testOrgLabel } = playwrightEnv;

const OPPORTUNITY_URL = `/opportunity/${RR_PERSONAL_DATA_PREFILL_OPPORTUNITY_DATA.opportunityId}`;

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "Application form completion happy path - Research & Related Personal Data (Generated)",
  { tag: [APPLY_FORMS, FULL_REGRESSION] },
  async (
    { page, context }: { page: Page; context: BrowserContext },
    testInfo: TestInfo,
  ) => {
    test.setTimeout(600_000); // 10-min timeout

    const isMobile = testInfo.project.name.match(/[Mm]obile/);

    // Given the user is logged in
    await authenticateE2eUser(page, context, !!isMobile);

    // Call reusable create application function from utils
    /**
     * Covers "Starting a new application" flow in the feature file
     * (includes modal interaction, organization selection, and application creation)
     */
    await createApplication(page, OPPORTUNITY_URL, testOrgLabel);

    // When the user clicks on a form link
    // Then the form opens
    // And the user fills out the form with valid test data
    // And the user clicks Save
    // Fill the SF-424 (R&R) first, which prefills the PD/PI's name
    const suffix = Date.now();
    await fillForm(
      testInfo,
      page,
      SF424_R_R_FORM_CONFIG,
      PREFILL_SF424_R_R_COVER_SHEET_DATA.buildTestData(suffix),
    );
    await fillForm(
      testInfo,
      page,
      RR_PERSONAL_DATA_FORM_CONFIG,
      RR_PERSONAL_DATA_PREFILL_OPPORTUNITY_DATA.buildTestData(suffix),
      false,
    );

    /* Covers "Form status validation" flow in the feature file,
     * which includes verification of the status in form and application landing page after saving a completed form.
     */
    await verifyFormStatusAfterSave(page, "complete");

    await page.reload();
    await expect(page.getByText(/Data will be confidential\./)).toBeVisible();
    for (const [index, person] of RR_PERSONAL_DATA_CO_DIRECTORS.entries()) {
      await expect(
        page.getByRole("heading", {
          name: `Co-Project Director/Co-Principal Investigator ${index + 1}`,
          level: 6,
          exact: true,
        }),
      ).toBeVisible();
      const prefix = `co_project_directors[${index}]`;
      await expect(page.getByTestId(`${prefix}--name--first_name`)).toHaveValue(
        person.firstName,
      );
      await expect(page.locator(`[id="${prefix}--ethnicity"]`)).toHaveValue(
        person.ethnicity,
      );
    }
    await expect(page.getByRole("heading", { level: 7 })).toHaveCount(0);
  },
);
