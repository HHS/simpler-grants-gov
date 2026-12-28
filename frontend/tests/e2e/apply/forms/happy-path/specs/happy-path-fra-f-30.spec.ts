/**
 * @feature Apply - Application Form Happy Path
 * @featureFile e2e/apply/forms/happy-path/features/happy-path-forms.feature
 * @scenario Application form completion happy path - FRA F 30 (Generated)
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { FRA_F_30_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/fra-f-30-data";
import {
  FRA_F_30_FORM_CONFIG,
  FRA_F_30_FORM_MATCHER,
  FRA_F_30_PLACES,
} from "tests/e2e/apply/fixtures/fra-f-30-field-definitions";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { addFieldListEntries } from "tests/e2e/utils/forms/field-list-utils";
import { openForm } from "tests/e2e/utils/forms/form-navigation-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillFormPartial } from "tests/e2e/utils/forms/general-forms-filling";
import { clickSaveButton } from "tests/e2e/utils/forms/save-form-utils";
import { verifyFormStatusAfterSave } from "tests/e2e/utils/forms/verify-form-status-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;

const OPPORTUNITY_URL = `/opportunity/${FRA_F_30_GENERATED_OPPORTUNITY_DATA.opportunityId}`;

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "Application form completion happy path - FRA F 30 (Generated)",
  { tag: [APPLY_FORMS, FULL_REGRESSION] },
  async (
    { page, context }: { page: Page; context: BrowserContext },
    testInfo: TestInfo,
  ) => {
    test.setTimeout(600_000); // 10-min timeout

    const isMobile = testInfo.project.name.match(/[Mm]obile/);

    // Given the user is logged in
    await authenticateE2eUser(page, context, !!isMobile);

    // And the user has started an application
    await createApplication(page, OPPORTUNITY_URL);

    // When the user opens the form
    const opened = await openForm(page, FRA_F_30_FORM_MATCHER);
    if (!opened) {
      throw new Error("Could not open FRA F 30 (Generated)");
    }

    // And adds a place of performance, which fillForm can't do
    await addFieldListEntries(page, FRA_F_30_PLACES, 1);

    // And fills out the form with valid test data
    await fillFormPartial(
      testInfo,
      page,
      FRA_F_30_FORM_CONFIG.fields,
      FRA_F_30_GENERATED_OPPORTUNITY_DATA.buildTestData(Date.now()),
    );

    // And clicks Save
    await clickSaveButton(page, FRA_F_30_FORM_CONFIG.saveButtonTestId);

    // Then the form saves with no errors
    await verifyFormStatusAfterSave(page, "complete");
  },
);
