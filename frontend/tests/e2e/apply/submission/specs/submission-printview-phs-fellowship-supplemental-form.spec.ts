/**
 * @feature Apply - Happy Path - Application Submission and Print View Workflow for both Organization and Individual users
 * @scenario Complete the Application Submission and Print View workflow for an <user type> user
 */

import { copyFile } from "node:fs/promises";
import { test } from "@playwright/test";
import {
  PHS_FELLOWSHIP_OPPORTUNITY,
  PHS_FELLOWSHIP_PRIOR_SUPPORT,
  PHS_FELLOWSHIP_REGISTRY_NUMBERS,
} from "tests/e2e/apply/fixtures/phs-fellowship-supplemental-form-data";
import { verifyFellowshipPrefill } from "tests/e2e/apply/fixtures/phs-fellowship-supplemental-form-field-definitions";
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
  PHS_FELLOWSHIP_OPPORTUNITY.opportunityNumber,
);

const trainingPlanFiles = [
  "training_activities",
  "research_project_aims",
  "research_project_strategy",
  "responsible_conduct_of_research",
];

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const { userType, orgLabel } of [
  { userType: "Organization", orgLabel: playwrightEnv.testOrgLabel },
  { userType: "Individual", orgLabel: undefined },
]) {
  test(
    `Complete the PHS Fellowship Supplemental Form Submission and Print View workflow for an ${userType} user`,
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
      const suffix = Date.now();
      const filledForms: FilledFormEntry[] = [];
      for (const [index, form] of opportunity.forms.entries()) {
        const testData = buildHappyPathTestData(form, suffix + index);
        // Give each PDF a distinct name because all four print in the same section.
        if (form.formKey === "phsFellowshipGenerated") {
          for (const key of trainingPlanFiles) {
            const pdf = testInfo.outputPath(`${key}.pdf`);
            await copyFile(testData[key], pdf);
            testData[key] = pdf;
          }
        }
        await fillForm(testInfo, page, form.formConfig, testData, false);
        await verifyFormStatusAfterSave(page, "complete");
        await verifyFormOmb(page, form.formConfig.omb);
        filledForms.push({
          ...form,
          testData,
          printUrl: buildPrintUrl(page.url()),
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
      const [cover, otherInfo, fellowship] = filledForms;
      await validateAllPrintViews(printPage, [cover, otherInfo]);
      await validateAttachmentPrintViewSection(
        printPage,
        "form-section-project-documents",
        otherInfo.testData.otherAttachments,
      );
      await validateAllPrintViews(printPage, [fellowship]);
      await verifyFellowshipPrefill(printPage, "New");
      for (const [index, number] of PHS_FELLOWSHIP_REGISTRY_NUMBERS.entries()) {
        await validatePrintViewField(
          printPage,
          `registry_numbers[${index}]`,
          number,
        );
      }
      for (const [field, value] of Object.entries(
        PHS_FELLOWSHIP_PRIOR_SUPPORT,
      )) {
        await validatePrintViewField(
          printPage,
          `prior_support_records[0]--${field}`,
          value,
        );
      }

      const { testData } = fellowship;
      for (const [section, file] of [
        ["form-section-candidate", testData.goals],
        [
          "form-section-other-research-training-plan-section",
          testData.vertebrate_animals,
        ],
        [
          "form-section-additional-information",
          testData.concurrent_support_description,
        ],
        ["form-section-appendix", testData.appendix],
      ]) {
        await validateAttachmentPrintViewSection(printPage, section, file);
      }
      for (const key of trainingPlanFiles) {
        await validateAttachmentPrintViewSection(
          printPage,
          "form-section-research-training-plan",
          testData[key],
        );
      }
    },
  );
}
