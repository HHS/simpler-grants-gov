/**
 * @feature Apply - Application Form Happy Path
 * @featureFile e2e/apply/forms/happy-path/features/happy-path-forms.feature
 * @scenario Application form completion happy path - <Senior/Key Person form>
 */

import {
  test,
  type BrowserContext,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { PREFILL_SF424_R_R_COVER_SHEET_DATA } from "tests/e2e/apply/fixtures/prefill-opportunities-data";
import { SENIOR_KEY_PERSON_PREFILL_OPPORTUNITIES } from "tests/e2e/apply/fixtures/senior-key-person-data";
import { SF424_R_R_FORM_CONFIG } from "tests/e2e/apply/fixtures/sf424-r-r-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { addFieldListEntries } from "tests/e2e/utils/forms/field-list-utils";
import { openForm } from "tests/e2e/utils/forms/form-navigation-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import {
  fillForm,
  fillFormPartial,
} from "tests/e2e/utils/forms/general-forms-filling";
import { clickSaveButton } from "tests/e2e/utils/forms/save-form-utils";
import { verifyFormStatusAfterSave } from "tests/e2e/utils/forms/verify-form-status-utils";
import { buildHappyPathTestData } from "tests/e2e/utils/submission/print-view-utils";
import { scenariosForEachForm } from "tests/e2e/utils/submission/scenarios-for-each-form";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const { testOrgLabel } = playwrightEnv;

// Skip non-Chrome browsers in staging to avoid OTP rate-limiting
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

// Each form has a matcher of its own, so build each form's scenario on its own.
const scenarios = SENIOR_KEY_PERSON_PREFILL_OPPORTUNITIES.flatMap(
  (formUnderTest) =>
    scenariosForEachForm(
      [formUnderTest],
      [
        {
          testName: "Application form completion happy path",
          formMatcher: formUnderTest.formMatcher,
        },
      ],
    ),
);

for (const {
  testName,
  opportunityConfig: { opportunityUrl },
  form,
  formMatcher,
} of scenarios) {
  test(
    testName,
    { tag: [APPLY_FORMS, FULL_REGRESSION] },
    async (
      { page, context }: { page: Page; context: BrowserContext },
      testInfo: TestInfo,
    ) => {
      // Each person attaches up to four documents, and each upload takes up to a minute
      // in CI
      test.setTimeout(900_000); // 15-min timeout

      const isMobile = testInfo.project.name.match(/[Mm]obile/);

      // Given the user is logged in
      await authenticateE2eUser(page, context, !!isMobile);

      // And the user has started an application
      await createApplication(page, opportunityUrl, testOrgLabel);

      // Fill the SF-424 (R&R) first, which prefills the PD/PI's profile
      await fillForm(
        testInfo,
        page,
        SF424_R_R_FORM_CONFIG,
        PREFILL_SF424_R_R_COVER_SHEET_DATA.buildTestData(Date.now()),
      );

      // When the user opens the form
      const opened = await openForm(page, formMatcher);
      if (!opened) {
        throw new Error(`Could not open ${form.formConfig.formName}`);
      }

      // And adds a senior/key person beside the PD/PI
      await addFieldListEntries(page, "senior_key_persons", 1);

      // And fills out both people's profiles, attaching their documents
      await fillFormPartial(
        testInfo,
        page,
        form.formConfig.fields,
        buildHappyPathTestData(form, Date.now()),
      );

      // And clicks Save
      await clickSaveButton(page, form.formConfig.saveButtonTestId);

      // Then the form saves with no errors
      await verifyFormStatusAfterSave(page, "complete");
    },
  );
}
