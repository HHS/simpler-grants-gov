/**
 * @feature Apply - Happy Path - Project Narrative Attachment Form Submission and Print View Workflow
 * @scenario Complete the Project Narrative Attachment Form Submission and Print View workflow for an <user type> user
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { PROJECT_NARRATIVE_ATTACHMENT_OPPORTUNITIES } from "tests/e2e/apply/fixtures/project-narrative-attachment-data";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import { verifyFormOmb } from "tests/e2e/utils/forms/verify-form-omb-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";
import { loadOpportunityConfig } from "tests/e2e/utils/submission/load-opportunity-config";
import type { FilledFormEntry } from "tests/e2e/utils/submission/opportunity-print-view.types";
import {
  buildHappyPathTestData,
  buildPrintUrl,
  navigateToPrintView,
  validateAllPrintViews,
  validateAttachmentPrintViewSection,
} from "tests/e2e/utils/submission/print-view-utils";
import {
  submitApplicationAndVerify,
  verifySubmissionConfirmation,
} from "tests/e2e/utils/submission/submit-application-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;

const { testOrgLabel } = playwrightEnv;

const applicantScenarios = PROJECT_NARRATIVE_ATTACHMENT_OPPORTUNITIES.flatMap(
  ({ formLabel, opportunityNumber, attachmentSectionId }) => {
    const opportunityConfig = loadOpportunityConfig(opportunityNumber);
    return [
      {
        testName: `Complete the ${formLabel} Submission and Print View workflow for an Organization user`,
        orgLabel: testOrgLabel,
        opportunityConfig,
        attachmentSectionId,
      },
      {
        testName: `Complete the ${formLabel} Submission and Print View workflow for an Individual user`,
        orgLabel: undefined,
        opportunityConfig,
        attachmentSectionId,
      },
    ];
  },
);

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const {
  testName,
  opportunityConfig,
  orgLabel,
  attachmentSectionId,
} of applicantScenarios) {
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
      // Given the user is logged in
      await authenticateE2eUser(page, context, !!isMobile);

      // --- Navigate to Opportunity page and start a new application ---
      // And the user launches the URL for an opportunity with an open Project Narrative competition
      // When the user clicks "Start Application", selects applicant type and creates the application
      await createApplication(page, opportunityConfig.opportunityUrl, orgLabel);
      const applicationUrl = page.url();

      // --- Fill required forms and collect print URLs ---
      // This opportunity contains a single form (Project Narrative Attachment Form).
      // The loop follows the shared pattern across all print view specs
      // to maintain consistency, even though only one iteration is expected here.
      const filledForms: FilledFormEntry[] = [];

      for (const [index, form] of opportunityConfig.forms.entries()) {
        const testData = buildHappyPathTestData(form, baseSuffix + index);

        await fillForm(testInfo, page, form.formConfig, testData, false);

        // Verify save succeeded while still on the form page
        await verifyFormStatusAfterSave(page, "complete");
        await verifyFormOmb(page, form.formConfig.omb);

        // Capture the form URL now - verifyFormStatusOnApplication navigates away
        const formUrl = page.url();

        await verifyFormStatusOnApplication(
          page,
          "complete",
          form.formConfig.formName,
          applicationUrl,
        );

        filledForms.push({
          formKey: form.formKey,
          formConfig: form.formConfig,
          testData,
          printUrl: buildPrintUrl(formUrl),
          expectedPrepopulatedFields: form.expectedPrepopulatedFields,
          userEnteredFieldTestIds: form.userEnteredFieldTestIds,
        });
      }

      // Return to application landing page before submitting
      await page.goto(applicationUrl);
      await page.waitForLoadState("domcontentloaded");

      // --- Submit Application ---
      // When the user clicks "Submit application"
      // Then the application is submitted successfully
      await submitApplicationAndVerify(page, "success");

      // --- Confirmation Page Validation ---
      await verifySubmissionConfirmation(page);

      // --- Print View Validation (one page per form) ---
      await validateAllPrintViews(page, filledForms);

      // --- Optional Attachment Validation ---
      for (const { testData, printUrl } of filledForms) {
        if (testData["attachments"]) {
          await navigateToPrintView(page, printUrl);
          await validateAttachmentPrintViewSection(
            page,
            attachmentSectionId,
            testData["attachments"],
          );
        }
      }
    },
  );
}
