/**
 * @feature Apply - Happy Path - Senior/Key Person Profile Submission and Print View Workflow
 * @scenario Complete the Senior/Key Person Profile Submission and Print View workflow for an <user type> user
 */

import path from "path";
import {
  expect,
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
import { chooseFormsForSubmission } from "tests/e2e/utils/forms/choose-forms-for-submission-utils";
import { addFieldListEntries } from "tests/e2e/utils/forms/field-list-utils";
import { openForm } from "tests/e2e/utils/forms/form-navigation-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import {
  fillForm,
  fillFormPartial,
} from "tests/e2e/utils/forms/general-forms-filling";
import { clickSaveButton } from "tests/e2e/utils/forms/save-form-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";
import {
  buildHappyPathTestData,
  buildPrintUrl,
  validateAllPrintViews,
} from "tests/e2e/utils/submission/print-view-utils";
import { scenariosForEachForm } from "tests/e2e/utils/submission/scenarios-for-each-form";
import {
  submitApplicationAndVerify,
  verifySubmissionConfirmation,
} from "tests/e2e/utils/submission/submit-application-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;

const { testOrgLabel } = playwrightEnv;

// Each person's documents print in the section that holds their profile.
const ATTACHMENT_SECTION_IDS = {
  principal_investigator: "form-section-pd-pi-profile",
  "senior_key_persons[0]": "form-section-senior-key-person-profiles",
};

// Each form has a matcher of its own, so build each form's scenarios on their own.
const applicantScenarios = SENIOR_KEY_PERSON_PREFILL_OPPORTUNITIES.flatMap(
  (formUnderTest) =>
    scenariosForEachForm(
      [formUnderTest],
      [
        {
          testName: "Submission and Print View workflow - Organization user",
          orgLabel: testOrgLabel,
          formMatcher: formUnderTest.formMatcher,
        },
        {
          testName: "Submission and Print View workflow - Individual user",
          orgLabel: undefined,
          formMatcher: formUnderTest.formMatcher,
        },
      ],
    ),
);

// Skip non-Chrome browsers in staging to avoid MFA OTP rate-limiting.
test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

for (const {
  testName,
  orgLabel,
  opportunityConfig: { opportunityUrl },
  form,
  formMatcher,
} of applicantScenarios) {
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

      // --- Login ---
      await authenticateE2eUser(page, context, !!isMobile);

      // --- Navigate to Opportunity page and start a new application ---
      await createApplication(page, opportunityUrl, orgLabel);
      const applicationUrl = page.url();

      // Fill the SF-424 (R&R) first, which prefills the PD/PI's profile
      await fillForm(
        testInfo,
        page,
        SF424_R_R_FORM_CONFIG,
        PREFILL_SF424_R_R_COVER_SHEET_DATA.buildTestData(Date.now()),
      );

      // --- Fill the form ---
      // fillForm can't add a field list entry, so open the form, add a
      // senior/key person and fill both profiles here.
      const testData = buildHappyPathTestData(form, Date.now());
      const opened = await openForm(page, formMatcher);
      if (!opened) {
        throw new Error(`Could not open ${form.formConfig.formName}`);
      }
      await addFieldListEntries(page, "senior_key_persons", 1);
      await fillFormPartial(testInfo, page, form.formConfig.fields, testData);
      await clickSaveButton(page, form.formConfig.saveButtonTestId);

      // Verify save succeeded while still on the form page
      await verifyFormStatusAfterSave(page, "complete");

      // Capture the form URL now - verifyFormStatusOnApplication navigates away
      const formUrl = page.url();

      await verifyFormStatusOnApplication(
        page,
        "complete",
        formMatcher,
        applicationUrl,
      );

      await chooseFormsForSubmission(page, [formMatcher]);

      // --- Submit Application ---
      await submitApplicationAndVerify(page, "success");

      // --- Confirmation Page Validation ---
      await verifySubmissionConfirmation(page);

      // --- Print View Validation ---
      await validateAllPrintViews(page, [
        {
          formKey: form.formKey,
          formConfig: form.formConfig,
          testData,
          printUrl: buildPrintUrl(formUrl),
          expectedPrepopulatedFields: form.expectedPrepopulatedFields,
          userEnteredFieldTestIds: form.userEnteredFieldTestIds,
        },
      ]);

      // --- Attachment Validation ---
      // validateAttachmentPrintViewSection expects one file per section, and each
      // profile section lists every document the person attached. Count each file
      // name, since one file can be attached to more than one document.
      for (const [person, sectionId] of Object.entries(
        ATTACHMENT_SECTION_IDS,
      )) {
        const fileCounts = new Map<string, number>();
        for (const [key, field] of Object.entries(form.formConfig.fields)) {
          if (field.type === "file" && key.startsWith(`${person}--`)) {
            const fileName = path.basename(testData[key]);
            fileCounts.set(fileName, (fileCounts.get(fileName) ?? 0) + 1);
          }
        }
        const listItems = page
          .locator(`[id="${sectionId}"]`)
          .getByRole("listitem");
        for (const [fileName, count] of fileCounts) {
          await expect(listItems.filter({ hasText: fileName })).toHaveCount(
            count,
          );
        }
      }
    },
  );
}
