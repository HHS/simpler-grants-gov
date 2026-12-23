/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - project-abstract-summary
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { OPPORTUNITY_ID } from "tests/e2e/apply/fixtures/general-apply-fixtures";
import { PREFILL_SF424_OPPORTUNITY } from "tests/e2e/apply/fixtures/prefill-opportunities-data";
import { PROJECT_ABSTRACT_SUMMARY_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/project-abstract-summary-data";
import {
  PROJECT_ABSTRACT_SUMMARY_FORM_MATCHER,
  PROJECT_ABSTRACT_SUMMARY_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/project-abstract-summary-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { openForm } from "tests/e2e/utils/forms/form-navigation-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { saveForm } from "tests/e2e/utils/forms/save-form-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const { testOrgLabel } = playwrightEnv;
const SF424_FORM_MATCHER =
  /Application\s+for\s+Federal\s+Assistance\s+\(SF-424\)/i;

// With an SF-424 in the application, the errors for the prefilled fields name it.
const PREFILLED_FIELD_ERRORS =
  PROJECT_ABSTRACT_SUMMARY_REQUIRED_FIELD_ERRORS.map((error) =>
    error.fieldId === "project_abstract"
      ? error
      : {
          ...error,
          message: `${error.message}. Enter it in the Application for Federal Assistance (SF-424).`,
        },
  );

const opportunities = [
  {
    variant: "handwritten",
    opportunityUrl: `/opportunity/${OPPORTUNITY_ID}`,
    saveCoverSheet: false,
    expectedErrors: PROJECT_ABSTRACT_SUMMARY_REQUIRED_FIELD_ERRORS,
  },
  {
    variant: "generated",
    opportunityUrl: `/opportunity/${PROJECT_ABSTRACT_SUMMARY_GENERATED_OPPORTUNITY_DATA.opportunityId}`,
    saveCoverSheet: false,
    expectedErrors: PROJECT_ABSTRACT_SUMMARY_REQUIRED_FIELD_ERRORS,
  },
  {
    variant: "generated, with an empty SF-424",
    opportunityUrl: `/opportunity/${PREFILL_SF424_OPPORTUNITY.opportunityId}`,
    saveCoverSheet: true,
    expectedErrors: PREFILLED_FIELD_ERRORS,
  },
];

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const {
  variant,
  opportunityUrl,
  saveCoverSheet,
  expectedErrors,
} of opportunities) {
  test(
    `Project Abstract Summary - error validation on empty save (${variant})`,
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
      await createApplication(page, opportunityUrl, testOrgLabel);
      const applicationUrl = page.url();

      // And the user saves an empty SF-424, which adds it to the application
      if (saveCoverSheet) {
        if (!(await openForm(page, SF424_FORM_MATCHER))) {
          throw new Error(
            "Could not open the SF-424 on the application forms page",
          );
        }
        await saveForm(page, true);
        await page.goto(applicationUrl);
        await page.waitForLoadState("domcontentloaded");
      }

      // And the Application landing page loads with the "Project Abstract Summary" form link visible
      // And the user clicks on a form link
      // Then the form opens
      const opened = await openForm(
        page,
        PROJECT_ABSTRACT_SUMMARY_FORM_MATCHER,
      );
      if (!opened) {
        throw new Error(
          "Could not find or open Project Abstract Summary form link on the application forms page",
        );
      }

      // When the user attempts to save with required fields left empty
      await saveForm(page, true);

      // Then required field validation errors are shown on the form
      await verifyFormStatusAfterSave(page, "incomplete", expectedErrors);

      // When the user navigates back to the application landing page
      // Then under the "Project Abstract Summary" form the status shows "Some issues found. Check your entries."
      await verifyFormStatusOnApplication(
        page,
        "incomplete",
        PROJECT_ABSTRACT_SUMMARY_FORM_MATCHER,
        applicationUrl,
      );
    },
  );
}
