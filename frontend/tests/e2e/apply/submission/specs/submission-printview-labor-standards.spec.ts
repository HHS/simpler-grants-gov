/**
 * @feature Apply - Happy Path - Assurances as to Labor Standards Submission and Print View Workflow
 * @scenario Complete the Assurances as to Labor Standards Submission and Print View workflow for an <user type> user
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { LABOR_STANDARDS_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/labor-standards-data";
import { LABOR_STANDARDS_FORM_MATCHER } from "tests/e2e/apply/fixtures/labor-standards-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";
import { loadOpportunityConfig } from "tests/e2e/utils/submission/load-opportunity-config";
import {
  buildHappyPathTestData,
  buildPrintUrl,
  validateAllPrintViews,
} from "tests/e2e/utils/submission/print-view-utils";
import {
  submitApplicationAndVerify,
  verifySubmissionConfirmation,
} from "tests/e2e/utils/submission/submit-application-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const { testOrgLabel } = playwrightEnv;

const opportunityConfig = loadOpportunityConfig(
  LABOR_STANDARDS_GENERATED_OPPORTUNITY_DATA.opportunityNumber,
);

const APPLICANTS = [
  { userType: "Organization", orgLabel: testOrgLabel },
  { userType: "Individual", orgLabel: undefined },
];

// Skip non-Chrome browsers in staging to avoid MFA OTP rate-limiting.
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const { userType, orgLabel } of APPLICANTS) {
  test(
    `Complete the Assurances as to Labor Standards (Generated) Submission and Print View workflow for an ${userType} user`,
    { tag: [APPLY_FORMS, FULL_REGRESSION] },
    async (
      { page, context }: { page: Page; context: BrowserContext },
      testInfo: TestInfo,
    ) => {
      test.setTimeout(600_000); // 10-min timeout

      const isMobile = testInfo.project.name.match(/[Mm]obile/);

      // --- Login ---
      await authenticateE2eUser(page, context, !!isMobile);

      // --- Navigate to Opportunity page and start a new application ---
      await createApplication(page, opportunityConfig.opportunityUrl, orgLabel);
      const applicationUrl = page.url();

      // The opportunity has this form only.
      const [form] = opportunityConfig.forms;

      const testData = buildHappyPathTestData(form, Date.now());
      await fillForm(testInfo, page, form.formConfig, testData, false);

      // --- Verify save succeeded while still on the form page ---
      await verifyFormStatusAfterSave(page, "complete");

      // --- Capture the form URL now; verifyFormStatusOnApplication navigates away ---
      const formUrl = page.url();

      await verifyFormStatusOnApplication(
        page,
        "complete",
        LABOR_STANDARDS_FORM_MATCHER,
        applicationUrl,
      );

      // --- Submit Application ---
      await submitApplicationAndVerify(page, "success");

      // --- Confirmation Page Validation ---
      await verifySubmissionConfirmation(page);

      // --- Print View Validation ---
      await validateAllPrintViews(page, [
        {
          formKey: form.formKey,
          formConfig: form.formConfig,
          testData,
          printUrl: buildPrintUrl(formUrl),
          expectedPrepopulatedFields: form.expectedPrepopulatedFields,
          userEnteredFieldTestIds: form.userEnteredFieldTestIds,
        },
      ]);
    },
  );
}
