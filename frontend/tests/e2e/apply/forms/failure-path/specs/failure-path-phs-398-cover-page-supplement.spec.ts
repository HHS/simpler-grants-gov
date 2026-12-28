/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - phs-398-cover-page-supplement
 */

import { expect, test } from "@playwright/test";
import { PHS_COVER_PAGE_SUPPLEMENT_OPPORTUNITY } from "tests/e2e/apply/fixtures/phs-398-cover-page-supplement-data";
import {
  PHS_COVER_PAGE_SUPPLEMENT_FOLLOW_UP_ERRORS,
  PHS_COVER_PAGE_SUPPLEMENT_FORM_CONFIG,
  PHS_COVER_PAGE_SUPPLEMENT_FORM_MATCHER,
  PHS_COVER_PAGE_SUPPLEMENT_REQUIRED_FIELD_ERRORS,
  SF424_R_R_RENEWAL_FORM_CONFIG,
  verifyCoverPagePrefill,
} from "tests/e2e/apply/fixtures/phs-398-cover-page-supplement-field-definitions";
import {
  RR_OTHER_PROJECT_INFO_FORM_CONFIG,
  RR_OTHER_PROJECT_INFO_FORM_MATCHER,
} from "tests/e2e/apply/fixtures/rr-other-project-information-field-definitions";
import { SF424_R_R_FORM_MATCHER } from "tests/e2e/apply/fixtures/sf424-r-r-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { openForm } from "tests/e2e/utils/forms/form-navigation-utils";
import { fillFormPartial } from "tests/e2e/utils/forms/general-forms-filling";
import { saveForm } from "tests/e2e/utils/forms/save-form-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const opportunityUrl = `/opportunity/${PHS_COVER_PAGE_SUPPLEMENT_OPPORTUNITY.opportunityId}`;

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "PHS 398 Cover Page Supplement (Generated) - empty save, missing follow-ups, and recovery",
  { tag: [APPLY_FORMS, FULL_REGRESSION] },
  async ({ page, context }, testInfo) => {
    test.setTimeout(300_000);
    await authenticateE2eUser(
      page,
      context,
      /mobile/i.test(testInfo.project.name),
    );
    await createApplication(page, opportunityUrl, playwrightEnv.testOrgLabel);
    const applicationUrl = page.url();

    await openForm(page, PHS_COVER_PAGE_SUPPLEMENT_FORM_MATCHER);
    await saveForm(page, true);
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      PHS_COVER_PAGE_SUPPLEMENT_REQUIRED_FIELD_ERRORS,
    );
    await verifyFormStatusOnApplication(
      page,
      "incomplete",
      PHS_COVER_PAGE_SUPPLEMENT_FORM_MATCHER,
      applicationUrl,
    );

    // Save only the two answers the supplement needs, in reverse order.
    await openForm(page, RR_OTHER_PROJECT_INFO_FORM_MATCHER);
    await fillFormPartial(
      testInfo,
      page,
      RR_OTHER_PROJECT_INFO_FORM_CONFIG.fields,
      { vertebrateAnimals: "Yes" },
    );
    await saveForm(page, true);
    await page.goto(applicationUrl);
    await openForm(page, SF424_R_R_FORM_MATCHER);
    await fillFormPartial(
      testInfo,
      page,
      SF424_R_R_RENEWAL_FORM_CONFIG.fields,
      { "application--application_type": "Renewal" },
    );
    await saveForm(page, true);
    await page.goto(applicationUrl);

    await openForm(page, PHS_COVER_PAGE_SUPPLEMENT_FORM_MATCHER);
    await verifyCoverPagePrefill(page, true);
    const { fields } = PHS_COVER_PAGE_SUPPLEMENT_FORM_CONFIG;
    const selectNo = async (id: string) => {
      await page.getByTestId(id).getByText("No", { exact: true }).click();
    };
    await selectNo(fields.incomeAnticipated.printTestId);
    await fillFormPartial(testInfo, page, fields, {
      euthanized: "Yes",
      avmaConsistent: "No",
      humanStemCells: "Yes",
      fetalTissue: "Yes",
      inventions: "Yes",
      recipientChanged: "Yes",
    });
    // Applicants must remove a partial number before choosing Unavailable.
    const registry = page.locator("#registry_numbers");
    const addNumber = registry.getByRole("button", {
      name: /add another entry/i,
    });
    const unavailable = page.locator("#registry_number_unavailable");
    await addNumber.click();
    await page.getByTestId("registry_numbers[0]").fill("00");
    await expect(unavailable).toBeDisabled();
    await page.getByTestId("registry_numbers[0]").clear();
    await expect(unavailable).toBeDisabled();
    await registry.getByRole("button", { name: /delete this entry/i }).click();
    await expect(unavailable).toBeEnabled();
    await page.locator('label[for="registry_number_unavailable"]').click();
    await expect(addNumber).toBeDisabled();
    await saveForm(page, true);
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      PHS_COVER_PAGE_SUPPLEMENT_FOLLOW_UP_ERRORS,
    );

    // Changing the source must disable every animal question without losing the renewal.
    await page.goto(applicationUrl);
    await openForm(page, RR_OTHER_PROJECT_INFO_FORM_MATCHER);
    await selectNo(
      RR_OTHER_PROJECT_INFO_FORM_CONFIG.fields.vertebrateAnimals.printTestId,
    );
    await saveForm(page, true);
    await page.goto(applicationUrl);
    await openForm(page, PHS_COVER_PAGE_SUPPLEMENT_FORM_MATCHER);
    await verifyCoverPagePrefill(page, false);
    for (const field of [
      fields.euthanized,
      fields.avmaConsistent,
      fields.justification,
    ]) {
      await expect(page.locator(field.selector)).toBeDisabled();
    }
    await expect(unavailable).toBeChecked();
    await selectNo(fields.fetalTissue.printTestId);
    await selectNo(fields.inventions.printTestId);
    await selectNo(fields.recipientChanged.printTestId);
    await saveForm(page);
    await verifyFormStatusAfterSave(page, "complete");
    await verifyFormStatusOnApplication(
      page,
      "complete",
      PHS_COVER_PAGE_SUPPLEMENT_FORM_MATCHER,
      applicationUrl,
    );
  },
);
