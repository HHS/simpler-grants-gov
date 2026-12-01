/**
 * @feature Apply - Application Form Happy Path
 * @featureFile e2e/apply/forms/happy-path/features/happy-path-forms.feature
 * @scenario Application form completion happy path - NASA Other Project Information
 */

import { expect, test } from "@playwright/test";
import { NASA_OTHER_PROJECT_INFORMATION_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/nasa-other-project-information-data";
import { NASA_OTHER_PROJECT_INFORMATION_FORM_CONFIG } from "tests/e2e/apply/fixtures/nasa-other-project-information-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { fillField } from "tests/e2e/utils/fields/fill-fields";
import { fillForm } from "tests/e2e/utils/forms/general-forms-filling";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const config = NASA_OTHER_PROJECT_INFORMATION_FORM_CONFIG;
const opportunity = NASA_OTHER_PROJECT_INFORMATION_OPPORTUNITY_DATA;

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "Application form completion happy path - NASA Other Project Information",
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
      `/opportunity/${opportunity.opportunityId}`,
      playwrightEnv.testOrgLabel,
    );
    const applicationUrl = page.url();

    const data = opportunity.buildTestData(Date.now());
    await fillForm(testInfo, page, config, data, false);
    await verifyFormStatusAfterSave(page, "complete");
    await page.reload();

    const fiscalYear = page.locator(config.fields.fiscalYear.selector);
    const effort = page.locator(config.fields.fullTimeEquivalents.selector);
    await expect(
      page.locator(config.fields.civilService.selector),
    ).toBeChecked();
    await expect(
      page.locator(config.fields.historicImpact.selector),
    ).toBeChecked();
    await expect(
      page.locator(config.fields.internationalParticipation.selector),
    ).toBeChecked();
    await expect(page.locator(config.fields.equipment.selector)).toBeChecked();
    await expect(fiscalYear).toHaveValue(data.fiscalYear);
    await expect(effort).toHaveValue(data.fullTimeEquivalents);
    await expect(
      page.locator(config.fields.historicExplanation.selector),
    ).toHaveValue(data.historicExplanation);
    await expect(
      page.locator(config.fields.internationalExplanation.selector),
    ).toHaveValue(data.internationalExplanation);

    // The active Grants.gov schema ends at 2021. The controls disable when
    // the applicant indicates NASA civil service personnel will not work on the project.
    await expect(fiscalYear.locator('option[value="2022"]')).toHaveCount(0);
    await fillField(
      page,
      {
        ...config.fields.civilService,
        selector:
          'input[name="civil_service--personnel_participate"][value="false"]',
      },
      false,
    );
    await expect(fiscalYear).toBeDisabled();
    await expect(effort).toBeDisabled();
    await verifyFormStatusOnApplication(
      page,
      "complete",
      config.formName,
      applicationUrl,
    );
  },
);
