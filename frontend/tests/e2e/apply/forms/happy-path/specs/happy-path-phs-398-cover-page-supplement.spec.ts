/**
 * @feature Apply - Application Form Happy Path
 * @featureFile tests/e2e/apply/forms/happy-path/features/happy-path-forms.feature
 * @scenario Application form completion happy path - PHS 398 Cover Page Supplement
 */

import { expect, test } from "@playwright/test";
import {
  buildPhs398CoverPageSupplementHappyPathTestData,
  PHS_COVER_PAGE_SUPPLEMENT_ENTRIES,
  PHS_COVER_PAGE_SUPPLEMENT_OPPORTUNITY,
} from "tests/e2e/apply/fixtures/phs-398-cover-page-supplement-data";
import {
  PHS_COVER_PAGE_SUPPLEMENT_FORM_CONFIG,
  verifyCoverPagePrefill,
} from "tests/e2e/apply/fixtures/phs-398-cover-page-supplement-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { openForm } from "tests/e2e/utils/forms/form-navigation-utils";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import { verifyFormOmb } from "tests/e2e/utils/forms/verify-form-omb-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";
import { loadOpportunityConfig } from "tests/e2e/utils/submission/load-opportunity-config";
import { buildHappyPathTestData } from "tests/e2e/utils/submission/print-view-utils";

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const opportunity = loadOpportunityConfig(
  PHS_COVER_PAGE_SUPPLEMENT_OPPORTUNITY.opportunityNumber,
);

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "Application form completion happy path - PHS 398 Cover Page Supplement (Generated)",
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
    for (const form of opportunity.forms) {
      const data = buildHappyPathTestData(form, suffix);
      await fillForm(testInfo, page, form.formConfig, data, false);
      await verifyFormStatusAfterSave(page, "complete");
      await verifyFormOmb(page, form.formConfig.omb);
      await verifyFormStatusOnApplication(
        page,
        "complete",
        form.formConfig.formName,
        applicationUrl,
      );
    }

    const { fields, formName } = PHS_COVER_PAGE_SUPPLEMENT_FORM_CONFIG;
    await openForm(page, formName);
    await verifyCoverPagePrefill(page, true);
    for (const [id, value] of Object.entries(
      PHS_COVER_PAGE_SUPPLEMENT_ENTRIES,
    )) {
      await expect(page.getByTestId(id)).toHaveValue(value);
    }
    await expect(page.locator("#registry_number_unavailable")).toBeDisabled();
    await expect(page.locator(fields.justification.selector)).toHaveValue(
      buildPhs398CoverPageSupplementHappyPathTestData(suffix).justification,
    );
  },
);
