/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - epa-keycontacts
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { EPA_KEY_CONTACTS_OPPORTUNITIES } from "tests/e2e/apply/fixtures/epa-key-contacts-data";
import {
  EPA_KEY_CONTACTS_FORM_MATCHER,
  EPA_KEY_CONTACTS_REQUIRED_FIELD_ERRORS,
  fieldDefinitionsEPAKeyContacts,
} from "tests/e2e/apply/fixtures/epa-key-contacts-field-definitions";
import { epaKeyContactsFailurePathTestData } from "tests/e2e/apply/fixtures/epa-key-contacts-fill-data";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { openForm } from "tests/e2e/utils/forms/form-navigation-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillFormPartial } from "tests/e2e/utils/forms/general-forms-filling";
import { saveForm } from "tests/e2e/utils/forms/save-form-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";
import { loadOpportunityConfig } from "tests/e2e/utils/submission/load-opportunity-config";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const { testOrgLabel } = playwrightEnv;

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const { formLabel, opportunityNumber } of EPA_KEY_CONTACTS_OPPORTUNITIES) {
  const { opportunityUrl } = loadOpportunityConfig(opportunityNumber);

  test(
    `${formLabel} Form - error validation with prefix-only data`,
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

      // And the Application landing page loads with the "EPA Key Contacts" form link visible
      // And the user clicks on a form link
      // Then the form opens
      const opened = await openForm(page, EPA_KEY_CONTACTS_FORM_MATCHER);
      if (!opened) {
        throw new Error(
          "Could not find or open EPA Key Contacts form link on the application forms page",
        );
      }

      // Fill only the prefix fields in each section to trigger validation errors
      // for all other required fields (First Name, Last Name, Address, Phone, etc.)
      await fillFormPartial(
        testInfo,
        page,
        fieldDefinitionsEPAKeyContacts,
        epaKeyContactsFailurePathTestData,
      );

      // Save with prefix-only data — expect validation errors for missing required fields
      // When the user attempts to save with partial data entered with required fields missing
      await saveForm(page, true);

      // Then required field validation errors are shown on the form
      await verifyFormStatusAfterSave(
        page,
        "incomplete",
        EPA_KEY_CONTACTS_REQUIRED_FIELD_ERRORS,
      );

      // When the user navigates back to the application landing page
      // Then under the "EPA Key Contacts" form the status shows "Some issues found. Check your entries."
      await verifyFormStatusOnApplication(
        page,
        "incomplete",
        EPA_KEY_CONTACTS_FORM_MATCHER,
        applicationUrl,
      );
    },
  );
}
