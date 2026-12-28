/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - sf424b-individual
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { SF424B_INDIVIDUAL_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/sf424b-individual-data";
import {
  SF424B_INDIVIDUAL_FORM_MATCHER,
  SF424B_INDIVIDUAL_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/sf424b-individual-field-definitions";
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
const OPPORTUNITY_URL = `/opportunity/${SF424B_INDIVIDUAL_OPPORTUNITY_DATA.opportunityId}`;

// Skip non-Chrome browsers in staging
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "SF-424B Individual (Generated) - error validation on empty save",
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
    const applicationUrl = page.url();

    // When the user opens the form
    const opened = await openForm(page, SF424B_INDIVIDUAL_FORM_MATCHER);
    if (!opened) {
      throw new Error(
        "Could not find or open SF-424B Individual (Generated) form link on the application forms page",
      );
    }

    // And saves it with required fields left empty
    await saveForm(page, true);

    // Then required field validation errors are shown on the form
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      SF424B_INDIVIDUAL_REQUIRED_FIELD_ERRORS,
    );

    // And the application landing page shows the form as incomplete
    await verifyFormStatusOnApplication(
      page,
      "incomplete",
      SF424B_INDIVIDUAL_FORM_MATCHER,
      applicationUrl,
    );
  },
);
