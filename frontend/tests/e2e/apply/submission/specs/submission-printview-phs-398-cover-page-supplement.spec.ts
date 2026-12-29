/**
 * @feature Apply - Happy Path - Application Submission and Print View Workflow for both Organization and Individual users
 * @scenario Complete the Application Submission and Print View workflow for an <user type> user
 */

import { copyFile } from "node:fs/promises";
import { test } from "@playwright/test";
import {
  PHS_COVER_PAGE_SUPPLEMENT_ENTRIES,
  PHS_COVER_PAGE_SUPPLEMENT_OPPORTUNITY,
} from "tests/e2e/apply/fixtures/phs-398-cover-page-supplement-data";
import { verifyCoverPagePrefill } from "tests/e2e/apply/fixtures/phs-398-cover-page-supplement-field-definitions";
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
import type { FilledFormEntry } from "tests/e2e/utils/submission/opportunity-print-view.types";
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
  PHS_COVER_PAGE_SUPPLEMENT_OPPORTUNITY.opportunityNumber,
);

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const { applicant, orgLabel } of [
  { applicant: "Organization", orgLabel: playwrightEnv.testOrgLabel },
  { applicant: "Individual", orgLabel: undefined },
]) {
  test(
    `Complete the PHS 398 Cover Page Supplement (Generated) Submission and Print View workflow for an ${applicant} user`,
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
      const filledForms: FilledFormEntry[] = [];

      for (const form of opportunity.forms) {
        const testData = buildHappyPathTestData(form, Date.now());
        // Both files print in section 4. Give the consent form a distinct name.
        if (testData.sampleConsent) {
          const consentPath = testInfo.outputPath("sample-consent.pdf");
          await copyFile(testData.sampleConsent, consentPath);
          testData.sampleConsent = consentPath;
        }
        await fillForm(testInfo, page, form.formConfig, testData, false);
        await verifyFormStatusAfterSave(page, "complete");
        await verifyFormOmb(page, form.formConfig.omb);
        filledForms.push({
          formKey: form.formKey,
          formConfig: form.formConfig,
          testData,
          printUrl: buildPrintUrl(page.url()),
          expectedPrepopulatedFields: form.expectedPrepopulatedFields,
          userEnteredFieldTestIds: form.userEnteredFieldTestIds,
          expectedSectionHeading: form.expectedSectionHeading,
        });
        await verifyFormStatusOnApplication(
          page,
          "complete",
          form.formConfig.formName,
          applicationUrl,
        );
      }

      await submitApplicationAndVerify(page, "success");
      await verifySubmissionConfirmation(page);

      const printPage = await context.newPage();
      const [coverSheet, projectInfo, supplement] = filledForms;
      await validateAllPrintViews(printPage, [coverSheet, projectInfo]);
      await validateAttachmentPrintViewSection(
        printPage,
        "form-section-project-documents",
        projectInfo.testData.otherAttachments,
      );
      await validateAllPrintViews(printPage, [supplement]);
      await verifyCoverPagePrefill(printPage, true);
      for (const [id, value] of Object.entries(
        PHS_COVER_PAGE_SUPPLEMENT_ENTRIES,
      )) {
        await validatePrintViewField(printPage, id, value);
      }
      for (const file of [
        supplement.testData.complianceAssurance,
        supplement.testData.sampleConsent,
      ]) {
        await validateAttachmentPrintViewSection(
          printPage,
          "form-section-4-human-fetal-tissue",
          file,
        );
      }
    },
  );
}
