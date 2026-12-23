/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - project-narrative-attachment
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { OPPORTUNITY_ID } from "tests/e2e/apply/fixtures/general-apply-fixtures";
import { PROJECT_NARRATIVE_ATTACHMENT_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/project-narrative-attachment-data";
import {
  PROJECT_NARRATIVE_ATTACHMENT_FORM_MATCHER,
  PROJECT_NARRATIVE_ATTACHMENT_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/project-narrative-attachment-field-definitions";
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

const opportunities = [
  ["handwritten", `/opportunity/${OPPORTUNITY_ID}`],
  [
    "generated",
    `/opportunity/${PROJECT_NARRATIVE_ATTACHMENT_GENERATED_OPPORTUNITY_DATA.opportunityId}`,
  ],
] as const;

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const [variant, opportunityUrl] of opportunities) {
  test(
    `Project Narrative Attachment Form - error validation on empty save (${variant})`,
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

      // And the Application landing page loads with the "Project Narrative Attachment" form link visible
      // And the user clicks on a form link
      // Then the form opens
      const opened = await openForm(
        page,
        PROJECT_NARRATIVE_ATTACHMENT_FORM_MATCHER,
      );
      if (!opened) {
        throw new Error(
          "Could not find or open Project Narrative Attachment Form link on the application forms page",
        );
      }

      // When the user attempts to save with no file uploaded for required attachment fields
      await saveForm(page, true); // expect validation errors

      // Then required field validation errors are shown on the form
      await verifyFormStatusAfterSave(
        page,
        "incomplete",
        PROJECT_NARRATIVE_ATTACHMENT_REQUIRED_FIELD_ERRORS,
      );

      // When the user navigates back to the application landing page
      // Then under the "Project Narrative Attachment" form the status shows "Some issues found. Check your entries."
      await verifyFormStatusOnApplication(
        page,
        "incomplete",
        PROJECT_NARRATIVE_ATTACHMENT_FORM_MATCHER,
        applicationUrl,
      );
    },
  );
}
