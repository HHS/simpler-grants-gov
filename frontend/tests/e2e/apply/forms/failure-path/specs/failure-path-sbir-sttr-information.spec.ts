/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - sbir-sttr-information
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { SBIR_STTR_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/sbir-sttr-information-data";
import {
  SBIR_STTR_FOLLOW_UP_ERRORS,
  SBIR_STTR_FORM_CONFIG,
  SBIR_STTR_FORM_MATCHER,
  SBIR_STTR_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/sbir-sttr-information-field-definitions";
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

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const { testOrgLabel } = playwrightEnv;
const OPPORTUNITY_URL = `/opportunity/${SBIR_STTR_GENERATED_OPPORTUNITY_DATA.opportunityId}`;

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "SBIR/STTR Information (Generated) - empty and conditional errors",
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
    await createApplication(page, OPPORTUNITY_URL, testOrgLabel);
    const applicationUrl = page.url();

    // And the Application landing page loads with the "SBIR/STTR Information (Generated)" form link visible
    // And the user clicks on a form link
    // Then the form opens
    const opened = await openForm(page, SBIR_STTR_FORM_MATCHER);
    if (!opened) {
      throw new Error(
        "Could not find or open SBIR/STTR Information (Generated) form link on the application forms page",
      );
    }

    // When the user attempts to save with required fields left empty
    await saveForm(page, true);

    // Then required field validation errors are shown on the form
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      SBIR_STTR_REQUIRED_FIELD_ERRORS,
    );

    const { fields } = SBIR_STTR_FORM_CONFIG;
    const data = SBIR_STTR_GENERATED_OPPORTUNITY_DATA.buildTestData(Date.now());
    // Leave the conditional text fields and uploads blank.
    delete data.other_agency;
    delete data.laboratory_or_agency_names;
    delete data.equivalent_work_agencies;
    delete data.commercialization_plan;
    delete data.research_partner_uei;
    await fillFormPartial(
      testInfo,
      page,
      {
        ...fields,
        research_entirely_in_united_states: {
          ...fields.research_entirely_in_united_states,
          selector:
            'input[name="project--domestic_research--answer"][value="false"]',
        },
        phase_ii_awards_received: {
          ...fields.phase_ii_awards_received,
          selector:
            'input[name="program--phase_ii_awards_received"][value="true"]',
        },
      },
      {
        ...data,
        research_entirely_in_united_states: "No",
        phase_ii_awards_received: "Yes",
      },
    );
    await saveForm(page, true);
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      SBIR_STTR_FOLLOW_UP_ERRORS,
    );

    // When the user navigates back to the application landing page
    // Then under the "SBIR/STTR Information (Generated)" form the status shows "Some issues found. Check your entries."
    await verifyFormStatusOnApplication(
      page,
      "incomplete",
      SBIR_STTR_FORM_MATCHER,
      applicationUrl,
    );
  },
);
