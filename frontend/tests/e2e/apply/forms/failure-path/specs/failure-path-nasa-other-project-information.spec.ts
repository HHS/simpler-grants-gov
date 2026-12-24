/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - nasa-other-project-information
 */

import { expect, test } from "@playwright/test";
import { NASA_OTHER_PROJECT_INFORMATION_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/nasa-other-project-information-data";
import {
  NASA_OTHER_PROJECT_INFORMATION_FOLLOW_UP_ERRORS,
  NASA_OTHER_PROJECT_INFORMATION_FORM_CONFIG,
  NASA_OTHER_PROJECT_INFORMATION_FORM_MATCHER,
  NASA_OTHER_PROJECT_INFORMATION_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/nasa-other-project-information-field-definitions";
import playwrightEnv from "tests/e2e/playwright-env";
import { VALID_TAGS } from "tests/e2e/tags";
import { createApplication } from "tests/e2e/utils/application/create-application-utils";
import { authenticateE2eUser } from "tests/e2e/utils/auth/authenticate-e2e-user-utils";
import { skipNonChromeOnStaging } from "tests/e2e/utils/auth/skip-non-chrome-staging-utils";
import { fillField } from "tests/e2e/utils/fields/fill-fields";
import { openForm } from "tests/e2e/utils/forms/form-navigation-utils";
import { FORM_SPEC_TIMEOUTS } from "tests/e2e/utils/forms/form-spec-timeouts";
import { fillFormPartial } from "tests/e2e/utils/forms/general-forms-filling";
import { saveForm } from "tests/e2e/utils/forms/save-form-utils";
import {
  verifyFormStatusAfterSave,
  verifyFormStatusOnApplication,
} from "tests/e2e/utils/forms/verify-form-status-utils";

test.use(FORM_SPEC_TIMEOUTS);

const { APPLY_FORMS, FULL_REGRESSION } = VALID_TAGS;
const formName = NASA_OTHER_PROJECT_INFORMATION_FORM_MATCHER;

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "NASA Other Project Information - error validation on empty save",
  { tag: [APPLY_FORMS, FULL_REGRESSION] },
  async ({ page, context }, testInfo) => {
    test.setTimeout(600_000); // 10-min timeout
    await authenticateE2eUser(
      page,
      context,
      /mobile/i.test(testInfo.project.name),
    );
    await createApplication(
      page,
      `/opportunity/${NASA_OTHER_PROJECT_INFORMATION_OPPORTUNITY_DATA.opportunityId}`,
      playwrightEnv.testOrgLabel,
    );
    const applicationUrl = page.url();

    expect(await openForm(page, formName)).toBe(true);
    await saveForm(page, true);
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      NASA_OTHER_PROJECT_INFORMATION_REQUIRED_FIELD_ERRORS,
    );
    await verifyFormStatusOnApplication(
      page,
      "incomplete",
      formName,
      applicationUrl,
    );
  },
);

test(
  "NASA points to missing year 2 effort and international participation roles and accepts corrections",
  { tag: [APPLY_FORMS, FULL_REGRESSION] },
  async ({ page, context }, testInfo) => {
    test.setTimeout(600_000); // 10-min timeout
    await authenticateE2eUser(
      page,
      context,
      /mobile/i.test(testInfo.project.name),
    );
    const opportunity = NASA_OTHER_PROJECT_INFORMATION_OPPORTUNITY_DATA;
    await createApplication(
      page,
      `/opportunity/${opportunity.opportunityId}`,
      playwrightEnv.testOrgLabel,
    );
    expect(await openForm(page, formName)).toBe(true);
    const { fields } = NASA_OTHER_PROJECT_INFORMATION_FORM_CONFIG;
    const data = opportunity.buildTestData(Date.now());
    await fillFormPartial(testInfo, page, fields, {
      civilService: data.civilService,
      fiscalYear: data.fiscalYear,
      fullTimeEquivalents: data.fullTimeEquivalents,
      historicImpact: data.historicImpact,
      historicExplanation: data.historicExplanation,
      internationalParticipation: data.internationalParticipation,
      internationalExplanation: data.internationalExplanation,
    });
    await page.locator("#civil_service--fiscal_year2").selectOption("2020");
    await saveForm(page, true);
    const errors = NASA_OTHER_PROJECT_INFORMATION_FOLLOW_UP_ERRORS;
    await verifyFormStatusAfterSave(page, "incomplete", errors);
    for (const { fieldId, message } of errors) {
      const link = page
        .getByTestId("alert")
        .getByRole("link", { name: message });
      await expect(link).toHaveAttribute("href", `#${fieldId}`);
      await link.click();
      await expect(page.locator(`#${fieldId}:target`)).toHaveCount(1);
    }
    const effort = page.locator("#civil_service--full_time_equivalents2");
    await effort.fill("0");
    await fillField(page, fields.roles, data.roles);
    await saveForm(page);
    await verifyFormStatusAfterSave(page, "complete");
    await page.reload();
    await expect(effort).toHaveValue("0");
    await expect(
      page.locator(
        'input[name="project_international_participation--roles[0]"]',
      ),
    ).toHaveValue(data.roles);
  },
);
