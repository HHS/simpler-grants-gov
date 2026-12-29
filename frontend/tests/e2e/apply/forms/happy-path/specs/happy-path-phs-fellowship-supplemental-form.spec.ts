/**
 * @feature Apply - Application Form Happy Path
 * @featureFile tests/e2e/apply/forms/happy-path/features/happy-path-forms.feature
 * @scenario Application form completion happy path - PHS Fellowship Supplemental Form
 */

import { expect, test } from "@playwright/test";
import {
  PHS_FELLOWSHIP_OPPORTUNITY,
  PHS_FELLOWSHIP_PRIOR_SUPPORT,
  PHS_FELLOWSHIP_REGISTRY_NUMBERS,
  PHS_FELLOWSHIP_TOTALS,
} from "tests/e2e/apply/fixtures/phs-fellowship-supplemental-form-data";
import { verifyFellowshipPrefill } from "tests/e2e/apply/fixtures/phs-fellowship-supplemental-form-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import { verifyFormOmb } from "tests/e2e/utils/forms/verify-form-omb-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";
import { loadOpportunityConfig } from "tests/e2e/utils/submission/load-opportunity-config";

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const opportunity = loadOpportunityConfig(
  PHS_FELLOWSHIP_OPPORTUNITY.opportunityNumber,
);

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "Application form completion happy path - PHS Fellowship Supplemental Form",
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
      opportunity.opportunityUrl,
      playwrightEnv.testOrgLabel,
    );
    const applicationUrl = page.url();
    const suffix = Date.now();
    const [cover, otherInfo, fellowship] = opportunity.forms;
    for (const form of [cover, otherInfo, fellowship]) {
      await fillForm(
        testInfo,
        page,
        form.formConfig,
        form.buildTestData(suffix),
        false,
      );
      await verifyFormStatusAfterSave(page, "complete");
      await verifyFormOmb(page, form.formConfig.omb);
      if (form !== fellowship) await page.goto(applicationUrl);
    }

    await page.reload();
    await verifyFellowshipPrefill(page, "New");
    await expect(
      page.locator("#introduction_to_application-visible"),
    ).toBeDisabled();
    for (const [index, number] of PHS_FELLOWSHIP_REGISTRY_NUMBERS.entries()) {
      await expect(page.getByTestId(`registry_numbers[${index}]`)).toHaveValue(
        number,
      );
    }
    await expect(page.locator("#registry_number_unavailable")).toBeDisabled();
    for (const [field, value] of Object.entries(PHS_FELLOWSHIP_PRIOR_SUPPORT)) {
      await expect(
        page.locator(`[id="prior_support_records[0]--${field}"]`),
      ).toHaveValue(value);
    }
    for (const [field, total] of Object.entries(PHS_FELLOWSHIP_TOTALS)) {
      await expect(page.getByTestId(field)).toBeDisabled();
      await expect(page.getByTestId(field)).toHaveValue(total);
    }
    await verifyFormStatusOnApplication(
      page,
      "complete",
      fellowship.formConfig.formName,
      applicationUrl,
    );
  },
);
