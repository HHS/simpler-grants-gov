/**
 * @feature Apply - Application Form Happy Path
 * @featureFile e2e/apply/forms/happy-path/features/happy-path-forms.feature
 * @scenario Application form completion happy path - PHS 398 Training Budget
 */

import { expect, test } from "@playwright/test";
import { PHS_398_TRAINING_BUDGET_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/phs-398-training-budget-data";
import { PHS_398_TRAINING_BUDGET_FORM_CONFIG } from "tests/e2e/apply/fixtures/phs-398-training-budget-field-definitions";
import { PREFILL_SF424_R_R_COVER_SHEET_DATA } from "tests/e2e/apply/fixtures/prefill-opportunities-data";
import { SF424_R_R_FORM_CONFIG } from "tests/e2e/apply/fixtures/sf424-r-r-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import { saveForm } from "tests/e2e/utils/forms/save-form-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";

const opportunity = PREFILL_SF424_R_R_COVER_SHEET_DATA;

test(
  "Application form completion happy path - PHS 398 Training Budget",
  { tag: [VALID_TAGS.APPLY_FORMS, VALID_TAGS.FULL_REGRESSION] },
  async ({ page, context }, testInfo) => {
    skipNonChromeOnStaging(testInfo);
    test.setTimeout(300_000);
    await authenticateE2eUser(
      page,
      context,
      /mobile/i.test(testInfo.project.name),
    );
    await createApplication(
      page,
      `/opportunity/${opportunity.opportunityId}`,
      playwrightEnv.testOrgLabel,
    );
    const applicationUrl = page.url();
    const suffix = Date.now();
    const cover = opportunity.buildTestData(suffix);
    const budget =
      PHS_398_TRAINING_BUDGET_OPPORTUNITY_DATA.buildTestData(suffix);
    await fillForm(testInfo, page, SF424_R_R_FORM_CONFIG, cover, false);
    await verifyFormStatusAfterSave(page, "complete");
    const coverUei = await page
      .getByTestId("applicant--organization--uei")
      .inputValue();
    expect(coverUei).toMatch(/^[A-Z0-9]{12}$/);
    expect(coverUei).not.toBe(budget.subawardUei);
    await page.goto(applicationUrl);
    await fillForm(
      testInfo,
      page,
      PHS_398_TRAINING_BUDGET_FORM_CONFIG,
      budget,
      false,
    );
    await verifyFormStatusAfterSave(page, "complete");
    await page.reload();
    await expect(page.getByTestId("totals--total")).toHaveValue("12601.00");
    await expect(
      page.getByTestId("periods[0]--predoc_total--full_time"),
    ).toHaveValue("5");
    await expect(
      page.getByTestId("periods[0]--indirect_cost2--type"),
    ).toHaveValue("Off-site");
    await expect(
      page.getByTestId("periods[0]--indirect_cost1--type"),
    ).toHaveValue("");
    await expect(page.getByTestId("organization--subaward_name")).toHaveValue(
      budget.subawardName,
    );

    const partnerUei = page.getByTestId("organization--subaward_uei");
    await expect(partnerUei).toHaveValue(budget.subawardUei);

    // Switching back to Project must use the applicant on the R&R cover.
    await page.getByText("Project", { exact: true }).click();
    await expect(partnerUei).toBeHidden();
    const applicantUei = page.getByTestId("organization--uei");
    await expect(applicantUei).toBeDisabled();
    await expect(applicantUei).toHaveValue(coverUei);
    const applicant = page.getByTestId("organization--cover_name");
    await expect(applicant).toBeDisabled();
    await expect(applicant).toHaveValue(cover["applicant--organization--name"]);
    await saveForm(page);
    await page.reload();
    await expect(applicant).toHaveValue(cover["applicant--organization--name"]);
    await expect(applicantUei).toHaveValue(coverUei);
    await verifyFormStatusOnApplication(
      page,
      "complete",
      PHS_398_TRAINING_BUDGET_FORM_CONFIG.formName,
      applicationUrl,
    );
  },
);
