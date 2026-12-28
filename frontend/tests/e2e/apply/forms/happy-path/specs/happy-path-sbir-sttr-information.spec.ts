/**
 * @feature Apply - Application Form Happy Path
 * @featureFile e2e/apply/forms/happy-path/features/happy-path-forms.feature
 * @scenario Application form completion happy path - SBIR/STTR Information (Generated)
 */

import {
  expect,
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { SBIR_STTR_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/sbir-sttr-information-data";
import { SBIR_STTR_FORM_CONFIG } from "tests/e2e/apply/fixtures/sbir-sttr-information-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { fillField } from "tests/e2e/utils/fields/fill-fields";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import { verifyFormStatusAfterSave } from "tests/e2e/utils/forms/verify-form-status-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const { testOrgLabel } = playwrightEnv;

const OPPORTUNITY_URL = `/opportunity/${SBIR_STTR_GENERATED_OPPORTUNITY_DATA.opportunityId}`;

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "Application form completion happy path - SBIR/STTR Information (Generated)",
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
    await fillForm(
      testInfo,
      page,
      SBIR_STTR_FORM_CONFIG,
      SBIR_STTR_GENERATED_OPPORTUNITY_DATA.buildTestData(Date.now()),
      false,
    );

    /* Covers "Form status validation" flow in the feature file,
     * which includes verification of the status in form and application landing page after saving a completed form.
     */
    await verifyFormStatusAfterSave(page, "complete");
    await page.reload();
    await expect(page.locator("#small_business--sbc_control_id")).toHaveValue(
      "001234567",
    );
    const { fields } = SBIR_STTR_FORM_CONFIG;
    await expect(page.locator(fields.program_type.selector)).toBeChecked();
    await expect(
      page.locator(fields.faculty_or_student_owned.selector),
    ).toBeChecked();
    await expect(
      page.locator(fields.research_partner_uei.selector),
    ).toHaveValue("EXAMPLE12345");
    const history = page.locator("#program--commercialization_history-visible");
    await expect(history).toBeDisabled();
    await fillField(
      page,
      {
        ...fields.phase_ii_awards_received,
        selector:
          'input[name="program--phase_ii_awards_received"][value="true"]',
      },
      true,
    );
    await expect(history).toBeEnabled();

    await fillField(
      page,
      {
        ...fields.program_type,
        selector: 'input[name="program--type"][value="STTR"]',
      },
      "STTR",
    );
    await expect(history).toBeDisabled();
    await expect(
      page.locator(fields.phase_ii_awards_received.selector),
    ).toBeDisabled();
    await expect(
      page.locator(fields.research_partner_uei.selector),
    ).toBeEnabled();

    await fillField(
      page,
      {
        ...fields.program_type,
        selector: 'input[name="program--type"][value="SBIR"]',
      },
      "SBIR",
    );
    await expect(
      page.locator(fields.phase_ii_awards_received.selector),
    ).toBeEnabled();
    await expect(
      page.locator(fields.research_partner_uei.selector),
    ).toBeDisabled();
  },
);
