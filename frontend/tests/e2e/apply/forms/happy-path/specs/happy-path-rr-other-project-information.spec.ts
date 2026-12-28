/**
 * @feature Apply - Application Form Happy Path
 * @featureFile e2e/apply/forms/happy-path/features/happy-path-forms.feature
 * @scenario Application form completion happy path - Research And Related Other Project Information (Generated)
 */

import {
  expect,
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { RR_OTHER_PROJECT_INFO_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/rr-other-project-information-data";
import { RR_OTHER_PROJECT_INFO_FORM_CONFIG } from "tests/e2e/apply/fixtures/rr-other-project-information-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import { verifyFormStatusAfterSave } from "tests/e2e/utils/forms/verify-form-status-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const { testOrgLabel } = playwrightEnv;

const OPPORTUNITY_URL = `/opportunity/${RR_OTHER_PROJECT_INFO_GENERATED_OPPORTUNITY_DATA.opportunityId}`;

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "Application form completion happy path - Research And Related Other Project Information (Generated)",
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
    await createApplication(page, OPPORTUNITY_URL, testOrgLabel);

    const data = RR_OTHER_PROJECT_INFO_GENERATED_OPPORTUNITY_DATA.buildTestData(
      Date.now(),
    );
    await fillForm(
      testInfo,
      page,
      RR_OTHER_PROJECT_INFO_FORM_CONFIG,
      data,
      false,
    );
    await verifyFormStatusAfterSave(page, "complete");

    await page.reload();
    const { fields } = RR_OTHER_PROJECT_INFO_FORM_CONFIG;
    await expect(page.locator(fields.exempt.selector)).toBeChecked();
    await expect(page.locator(fields.irbPending.selector)).toBeChecked();
    await expect(page.getByLabel("IRB Approval Date")).toHaveValue(
      data.irbApprovalDate,
    );
    await expect(page.getByLabel("IACUC Approval Date")).toHaveValue(
      data.iacucApprovalDate,
    );
    await expect(
      page.locator(fields.assessmentExplanation.selector),
    ).toHaveValue(data.assessmentExplanation);
  },
);
