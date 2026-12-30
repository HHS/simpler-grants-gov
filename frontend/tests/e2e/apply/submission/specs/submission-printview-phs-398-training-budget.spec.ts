/**
 * @feature Apply - Happy Path - Application Submission and Print View Workflow for both Organization and Individual users
 * @scenario Complete the Application Submission and Print View workflow for an <user type> user
 */

import { test } from "@playwright/test";
import { PHS_398_TRAINING_BUDGET_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/phs-398-training-budget-data";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import { verifyFormOmb } from "tests/e2e/utils/forms/verify-form-omb-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";
import { loadOpportunityConfig } from "tests/e2e/utils/submission/load-opportunity-config";
import {
  buildHappyPathTestData,
  buildPrintUrl,
  validateAllPrintViews,
  validateAttachmentPrintViewSection,
  validatePrintViewField,
} from "tests/e2e/utils/submission/print-view-utils";
import {
  submitApplicationAndVerify,
  verifySubmissionConfirmation,
} from "tests/e2e/utils/submission/submit-application-utils";

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const opportunity = loadOpportunityConfig(
  PHS_398_TRAINING_BUDGET_OPPORTUNITY_DATA.opportunityNumber,
);

const applicantScenarios = [
  { applicant: "Organization", orgLabel: playwrightEnv.testOrgLabel },
  { applicant: "Individual", orgLabel: undefined },
];

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const { applicant, orgLabel } of applicantScenarios) {
  test(
    `Complete the PHS 398 Training Budget submission and print workflow for an ${applicant} applicant`,
    { tag: [APPLY_FORMS, FULL_REGRESSION] },
    async ({ page, context }, testInfo) => {
      test.setTimeout(300_000);
      await authenticateE2eUser(
        page,
        context,
        /mobile/i.test(testInfo.project.name),
      );
      await createApplication(page, opportunity.opportunityUrl, orgLabel);
      const applicationUrl = page.url();

      const [form] = opportunity.forms;
      const testData = buildHappyPathTestData(form, Date.now());
      await fillForm(testInfo, page, form.formConfig, testData, false);
      await verifyFormStatusAfterSave(page, "complete");
      await verifyFormOmb(page, form.formConfig.omb);
      const printUrl = buildPrintUrl(page.url());
      await verifyFormStatusOnApplication(
        page,
        "complete",
        form.formConfig.formName,
        applicationUrl,
      );

      await submitApplicationAndVerify(page, "success");
      await verifySubmissionConfirmation(page);
      await validateAllPrintViews(page, [
        {
          formKey: form.formKey,
          formConfig: form.formConfig,
          testData,
          printUrl,
          expectedPrepopulatedFields: form.expectedPrepopulatedFields,
          userEnteredFieldTestIds: form.userEnteredFieldTestIds,
          expectedSectionHeading: form.expectedSectionHeading,
        },
      ]);
      await validatePrintViewField(page, "totals--total", "12601.00");
      await validateAttachmentPrintViewSection(
        page,
        "form-section-f-budget-justification",
        testData.justification,
      );
    },
  );
}
