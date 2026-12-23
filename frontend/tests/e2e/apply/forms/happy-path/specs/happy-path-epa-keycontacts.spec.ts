/**
 * @feature Apply - Application Form Happy Path
 * @featureFile e2e/apply/forms/happy-path/features/happy-path-forms.feature
 * @scenario Application form completion happy path - EPA Key Contacts
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import {
  buildEpaKeyContactsHappyPathTestData,
  EPA_KEY_CONTACTS_OPPORTUNITIES,
} from "tests/e2e/apply/fixtures/epa-key-contacts-data";
import { EPA_KEY_CONTACTS_FORM_CONFIG } from "tests/e2e/apply/fixtures/epa-key-contacts-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import { verifyFormStatusAfterSave } from "tests/e2e/utils/forms/verify-form-status-utils";
import { loadOpportunityConfig } from "tests/e2e/utils/submission/load-opportunity-config";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const { testOrgLabel } = playwrightEnv;

// Skip non-Chrome browsers in staging to avoid OTP rate-limiting
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const { formLabel, opportunityNumber } of EPA_KEY_CONTACTS_OPPORTUNITIES) {
  const { opportunityUrl } = loadOpportunityConfig(opportunityNumber);

  test(
    `Application form completion happy path - ${formLabel}`,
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
      await createApplication(page, opportunityUrl, testOrgLabel);

      // When the user clicks on a form link
      // Then the form opens
      // And the user fills out the form with valid test data
      // And the user clicks Save
      await fillForm(
        testInfo,
        page,
        EPA_KEY_CONTACTS_FORM_CONFIG,
        buildEpaKeyContactsHappyPathTestData(),
        false,
      );

      /* Covers "Form status validation" flow in the feature file,
       * which includes verification of the status in form and application landing page after saving a completed form.
       */
      await verifyFormStatusAfterSave(page, "complete");
    },
  );
}
