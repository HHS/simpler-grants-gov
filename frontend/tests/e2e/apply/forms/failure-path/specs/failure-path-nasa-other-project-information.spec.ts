/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - nasa-other-project-information
 */

import { expect, test } from "@playwright/test";
import { NASA_OTHER_PROJECT_INFORMATION_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/nasa-other-project-information-data";
import {
  NASA_OTHER_PROJECT_INFORMATION_FORM_MATCHER,
  NASA_OTHER_PROJECT_INFORMATION_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/nasa-other-project-information-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { openForm } from "tests/e2e/utils/forms/form-navigation-utils";
import { saveForm } from "tests/e2e/utils/forms/save-form-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const formName = NASA_OTHER_PROJECT_INFORMATION_FORM_MATCHER;

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "NASA Other Project Information - error validation on empty save",
  { tag: [APPLY_FORMS, FULL_REGRESSION] },
  async ({ page, context }, testInfo) => {
    test.setTimeout(300_000);
    await authenticateE2eUser(
      page,
      context,
      /mobile/i.test(testInfo.project.name),
    );
    await createApplication(
      page,
      `/opportunity/${NASA_OTHER_PROJECT_INFORMATION_OPPORTUNITY_DATA.opportunityId}`,
      playwrightEnv.testOrgLabel,
    );
    const applicationUrl = page.url();

    expect(await openForm(page, formName)).toBe(true);
    await saveForm(page, true);
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      NASA_OTHER_PROJECT_INFORMATION_REQUIRED_FIELD_ERRORS,
    );
    await verifyFormStatusOnApplication(
      page,
      "incomplete",
      formName,
      applicationUrl,
    );
  },
);
