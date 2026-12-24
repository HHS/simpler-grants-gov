/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - rr-other-project-information
 */

import {
  expect,
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { RR_OTHER_PROJECT_INFO_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/rr-other-project-information-data";
import {
  RR_OTHER_PROJECT_INFO_EXEMPT_YES,
  RR_OTHER_PROJECT_INFO_EXEMPTION_ERRORS,
  RR_OTHER_PROJECT_INFO_FOLLOW_UP_ERRORS,
  RR_OTHER_PROJECT_INFO_FORM_CONFIG,
  RR_OTHER_PROJECT_INFO_FORM_MATCHER,
  RR_OTHER_PROJECT_INFO_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/rr-other-project-information-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { fillField } from "tests/e2e/utils/fields/fill-fields";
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
const OPPORTUNITY_URL = `/opportunity/${RR_OTHER_PROJECT_INFO_GENERATED_OPPORTUNITY_DATA.opportunityId}`;

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "Research And Related Other Project Information (Generated) - required answers and follow-up recovery",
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

    // And the Application landing page loads with the "Research And Related Other Project Information (Generated)" form link visible
    // And the user clicks on a form link
    // Then the form opens
    const opened = await openForm(page, RR_OTHER_PROJECT_INFO_FORM_MATCHER);
    if (!opened) {
      throw new Error(
        "Could not find or open Research And Related Other Project Information (Generated) form link on the application forms page",
      );
    }

    // When the user attempts to save with required fields left empty
    await saveForm(page, true);

    // Then required field validation errors are shown on the form
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      RR_OTHER_PROJECT_INFO_REQUIRED_FIELD_ERRORS,
    );

    // When the user navigates back to the application landing page
    // Then under the "Research And Related Other Project Information (Generated)" form the status shows "Some issues found. Check your entries."
    await verifyFormStatusOnApplication(
      page,
      "incomplete",
      RR_OTHER_PROJECT_INFO_FORM_MATCHER,
      applicationUrl,
    );

    await openForm(page, RR_OTHER_PROJECT_INFO_FORM_MATCHER);
    const { fields } = RR_OTHER_PROJECT_INFO_FORM_CONFIG;
    const data = RR_OTHER_PROJECT_INFO_GENERATED_OPPORTUNITY_DATA.buildTestData(
      Date.now(),
    );
    await fillFormPartial(testInfo, page, fields, {
      humanSubjects: data.humanSubjects,
      exempt: data.exempt,
      irbPending: data.irbPending,
      vertebrateAnimals: data.vertebrateAnimals,
      iacucPending: data.iacucPending,
      proprietaryInformation: data.proprietaryInformation,
      environmentalImpact: data.environmentalImpact,
      assessment: data.assessment,
      historicSite: data.historicSite,
      internationalActivities: data.internationalActivities,
    });
    await saveForm(page, true);
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      RR_OTHER_PROJECT_INFO_FOLLOW_UP_ERRORS,
    );

    // Switching to exempt research replaces the date requirement with an exemption number.
    await fillField(page, RR_OTHER_PROJECT_INFO_EXEMPT_YES, "Yes");
    await fillFormPartial(testInfo, page, fields, {
      iacucApprovalDate: data.iacucApprovalDate,
      animalAssurance: data.animalAssurance,
      impactExplanation: data.impactExplanation,
      assessmentExplanation: data.assessmentExplanation,
      historicExplanation: data.historicExplanation,
      countries: data.countries,
      projectNarrative: data.otherAttachments,
    });
    await saveForm(page, true);
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      RR_OTHER_PROJECT_INFO_EXEMPTION_ERRORS,
    );

    const exemption = page.locator(
      "#human_subjects--exemption_numbers__combobox",
    );
    for (const number of ["1", "8"]) {
      await exemption.fill(number);
      await exemption.press("Enter");
    }
    await saveForm(page);
    await verifyFormStatusAfterSave(page, "complete");
    await page.reload();
    await expect(
      page.locator('input[name="human_subjects--exemption_numbers[0]"]'),
    ).toHaveValue("1");
    await expect(
      page.locator('input[name="human_subjects--exemption_numbers[1]"]'),
    ).toHaveValue("8");
    await expect(page.getByLabel("IRB Approval Date")).toBeHidden();
  },
);
