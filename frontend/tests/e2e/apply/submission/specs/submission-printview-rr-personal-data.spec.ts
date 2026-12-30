/**
 * @feature Apply - Happy Path - Application Submission and Print View Workflow for both Organization and Individual users
 * @scenario Complete the Application Submission and Print View workflow for an <user type> user
 *
 * Examples:
 * | user type    | who is applying           |
 * | Organization | Organization A            |
 * | Individual   | As an individual (myself) |
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import {
  RR_PERSONAL_DATA_CO_DIRECTORS,
  RR_PERSONAL_DATA_PREFILL_OPPORTUNITY_DATA,
} from "tests/e2e/apply/fixtures/rr-personal-data-data";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { chooseFormsForSubmission } from "tests/e2e/utils/forms/choose-forms-for-submission-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import { verifyFormOmb } from "tests/e2e/utils/forms/verify-form-omb-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";
import { loadPrefillOpportunityConfig } from "tests/e2e/utils/submission/load-opportunity-config";
import type { FilledFormEntry } from "tests/e2e/utils/submission/opportunity-print-view.types";
import {
  buildHappyPathTestData,
  buildPrintUrl,
  validateAllPrintViews,
  validatePrintViewField,
} from "tests/e2e/utils/submission/print-view-utils";
import {
  submitApplicationAndVerify,
  verifySubmissionConfirmation,
} from "tests/e2e/utils/submission/submit-application-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;

const { testOrgLabel } = playwrightEnv;

// Only the opportunity number is declared here.
// All opportunity/form details are resolved from form specific fixtures.
// Fill the SF-424 (R&R) first, which prefills the PD/PI's name
const opportunityConfig = loadPrefillOpportunityConfig(
  RR_PERSONAL_DATA_PREFILL_OPPORTUNITY_DATA.opportunityNumber,
  RR_PERSONAL_DATA_PREFILL_OPPORTUNITY_DATA.formKey,
);

const applicantScenarios = [
  {
    testName: `Complete the Research & Related Personal Data (Generated) Form, prefilled from the SF-424 (R&R), Submission and Print View workflow for an Organization user`,
    orgLabel: testOrgLabel,
  },
  {
    testName: `Complete the Research & Related Personal Data (Generated) Form, prefilled from the SF-424 (R&R), Submission and Print View workflow for an Individual user`,
    orgLabel: undefined,
  },
] as const;

// Wait up to 90 seconds for the cover sheet's save. Saving a prefill source
// pre-populates every form that prefills from it.
const COVER_SHEET_SAVE_TIMEOUT = 90_000;

// Skip non-Chrome browsers in staging to avoid MFA OTP rate-limiting.
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const { testName, orgLabel } of applicantScenarios) {
  test(
    testName,
    { tag: [APPLY_FORMS, FULL_REGRESSION] },
    async (
      { page, context }: { page: Page; context: BrowserContext },
      testInfo: TestInfo,
    ) => {
      test.setTimeout(600_000); // 10-min timeout

      const isMobile = testInfo.project.name.match(/[Mm]obile/);
      const baseSuffix = Date.now();

      // --- Login ---
      await authenticateE2eUser(page, context, !!isMobile);

      // --- Navigate to Opportunity page and start a new application ---
      await createApplication(page, opportunityConfig.opportunityUrl, orgLabel);
      const applicationUrl = page.url();

      // --- Fill required forms and collect print URLs ---
      const filledForms: FilledFormEntry[] = [];

      // --- Generate this form's happy-path test data ---
      for (const [index, form] of opportunityConfig.forms.entries()) {
        const testData = buildHappyPathTestData(form, baseSuffix + index);

        // --- Fill the form with generated unique data ---
        await fillForm(testInfo, page, form.formConfig, testData, false);

        // --- Verify save succeeded while still on the form page ---
        // Wait longer for the cover sheet, which is the first form.
        await verifyFormStatusAfterSave(
          page,
          "complete",
          undefined,
          undefined,
          index === 0 ? COVER_SHEET_SAVE_TIMEOUT : undefined,
        );
        await verifyFormOmb(page, form.formConfig.omb);

        // --- Capture the form URL ---
        const formUrl = page.url();

        // --- Verify form status on the application page ---
        await verifyFormStatusOnApplication(
          page,
          "complete",
          form.formConfig.formName,
          applicationUrl,
        );

        // --- Store form data and print URL for later validation ---
        filledForms.push({
          formKey: form.formKey,
          formConfig: form.formConfig,
          testData,
          printUrl: buildPrintUrl(formUrl),
          expectedPrepopulatedFields: form.expectedPrepopulatedFields,
          userEnteredFieldTestIds: form.userEnteredFieldTestIds,
          expectedSectionHeading:
            form.expectedSectionHeading ??
            /Project Director\/Principal Investigator and Co-Project Director/,
        });
      }

      // --- Return to application landing page before submitting ---
      await page.goto(applicationUrl);
      await page.waitForLoadState("domcontentloaded");

      // --- Answer "Submit with application?" for each optional form ---
      await chooseFormsForSubmission(
        page,
        filledForms.map(({ formConfig }) => formConfig.formName),
      );

      // --- Submit Application ---
      await submitApplicationAndVerify(page, "success");

      // --- Confirmation Page Validation ---
      await verifySubmissionConfirmation(page);

      // --- Print View Validation (one print url per form) ---
      await validateAllPrintViews(page, filledForms);
      for (const [index, person] of RR_PERSONAL_DATA_CO_DIRECTORS.entries()) {
        const prefix = `co_project_directors[${index}]`;
        await validatePrintViewField(
          page,
          `${prefix}--name--first_name`,
          person.firstName,
        );
        await validatePrintViewField(
          page,
          `${prefix}--name--last_name`,
          person.lastName,
        );
        await validatePrintViewField(
          page,
          `${prefix}--ethnicity`,
          person.ethnicity,
        );
      }
    },
  );
}
