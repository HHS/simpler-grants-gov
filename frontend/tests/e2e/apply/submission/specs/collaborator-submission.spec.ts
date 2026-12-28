/**
 * @feature Apply - Collaborator submission
 * @featureFile e2e/apply/submission/features/collaborator-submission.feature
 */

import { test } from "@playwright/test";
import { buildSF424BHappyPathTestData } from "tests/e2e/apply/fixtures/sf424b-data";
import { SF424B_FORM_CONFIG } from "tests/e2e/apply/fixtures/sf424b-field-definitions";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipDeployedEnvs } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import { selectFormInclusionOption } from "tests/e2e/utils/forms/select-form-inclusion-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";
import { submitApplicationAndVerify } from "tests/e2e/utils/submission/submit-application-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, SMOKE } = VALID_TAGS;

const OPPORTUNITY_URL = "/opportunity/f7a1c2b3-4d5e-6789-8abc-1234567890ab"; // TEST-APPLY-ORG-IND-ON01
const ORG_NAME = "E2E Test Organization";

test.beforeEach(() => {
  skipDeployedEnvs();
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
    await authenticateE2eUser(page, context, isMobile, "orgMember");

    // When the user starts an application for their organization
    await createApplication(page, OPPORTUNITY_URL, ORG_NAME);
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

    // And the user chooses not to include the conditional form
    await selectFormInclusionOption(
      page,
      "Disclosure of Lobbying Activities (SF-LLL)",
      "No",
    );

    // Then the application is submitted successfully
    await submitApplicationAndVerify(page, "success");
  },
);
