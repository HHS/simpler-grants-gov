/**
 * @feature Apply - Collaborator submission
 * @featureFile e2e/apply/submission/features/collaborator-submission.feature
 */

import { test } from "@playwright/test";
import { buildSF424BHappyPathTestData } from "tests/e2e/apply/fixtures/sf424b-data";
import { SF424B_FORM_CONFIG } from "tests/e2e/apply/fixtures/sf424b-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";
import { loadOpportunityConfig } from "tests/e2e/utils/submission/load-opportunity-config";
import { submitApplicationAndVerify } from "tests/e2e/utils/submission/submit-application-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, SMOKE } = VALID_TAGS;

// A single-form opportunity (SF-424B) open to organizations, with the same id in
// the local and staging seeds
const { opportunityUrl } = loadOpportunityConfig("E2E-SF424B-ORG-IND-01");
// The organization the Collaborator belongs to, as shown in the Start Application modal
const { testOrgLabel } = playwrightEnv;

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

/**
 * @scenario Collaborator can start, edit, and submit an application
 */
test(
  "Collaborator can start, edit, and submit an application",
  { tag: [APPLY_FORMS, SMOKE] },
  async ({ page, context }, testInfo) => {
    test.setTimeout(600_000); // 10-min timeout, like the other submission specs

    // Given the user is logged in as a Collaborator
    const isMobile = /mobile/i.test(testInfo.project.name);
    await authenticateE2eUser(page, context, isMobile, "orgCollaborator");

    // When the user starts an application for their organization
    await createApplication(page, opportunityUrl, testOrgLabel);
    const applicationUrl = page.url();

    // And the user completes the required form
    await fillForm(
      testInfo,
      page,
      SF424B_FORM_CONFIG,
      buildSF424BHappyPathTestData(Date.now()),
      false,
    );
    await verifyFormStatusAfterSave(page, "complete");
    await verifyFormStatusOnApplication(
      page,
      "complete",
      "SF-424B",
      applicationUrl,
    );

    // And the user submits the application
    // Then the application is submitted successfully
    await submitApplicationAndVerify(page, "success");
  },
);
