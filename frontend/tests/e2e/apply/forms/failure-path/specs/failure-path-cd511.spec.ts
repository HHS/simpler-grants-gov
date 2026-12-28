/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - cd511
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { CD511_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/cd511-data";
import {
  CD511_FORM_MATCHER,
  CD511_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/cd511-field-definitions";
import {
  CD511_GENERATED_FORM_MATCHER,
  CD511_GENERATED_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/cd511-generated-field-definitions";
import { OPPORTUNITY_ID } from "tests/e2e/apply/fixtures/general-apply-fixtures";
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

// Each CD511 form, with the opportunity that offers it and the errors an empty save shows.
const CD511_FORMS = [
  {
    testName: "CD511 error validation - required fields and inline errors",
    opportunityUrl: `/opportunity/${OPPORTUNITY_ID}`,
    formMatcher: CD511_FORM_MATCHER,
    requiredFieldErrors: CD511_REQUIRED_FIELD_ERRORS,
  },
  {
    testName:
      "CD511 (Generated) error validation - required fields and inline errors",
    opportunityUrl: `/opportunity/${CD511_GENERATED_OPPORTUNITY_DATA.opportunityId}`,
    formMatcher: CD511_GENERATED_FORM_MATCHER,
    requiredFieldErrors: CD511_GENERATED_REQUIRED_FIELD_ERRORS,
  },
] as const;

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const {
  testName,
  opportunityUrl,
  formMatcher,
  requiredFieldErrors,
} of CD511_FORMS) {
  test(
    testName,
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

      // And the Application landing page loads with the "CD511" form link visible
      // And the user clicks on a form link
      // Then the form opens
      const opened = await openForm(page, formMatcher);
      if (!opened) {
        throw new Error(
          "Could not find or open CD511 form link on the application forms page",
        );
      }

      // When the user attempts to save with required fields left empty
      await saveForm(page, true);

      // Then required field validation errors are shown on the form
      await verifyFormStatusAfterSave(page, "incomplete", requiredFieldErrors);

      // When the user navigates back to the application landing page
      // Then under the "CD511" form the status shows "Some issues found. Check your entries."
      await verifyFormStatusOnApplication(
        page,
        "incomplete",
        formMatcher,
        applicationUrl,
      );
    },
  );
}
