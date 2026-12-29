/**
 * @feature Apply - Application Form Failure Path
 * @featureFile tests/e2e/apply/forms/failure-path/features/failure-path-forms.feature
 * @scenario Application form completion failure path - phs-fellowship-supplemental-form
 */

import { expect, test } from "@playwright/test";
import {
  buildPhsFellowshipHappyPathTestData,
  PHS_FELLOWSHIP_OPPORTUNITY,
} from "tests/e2e/apply/fixtures/phs-fellowship-supplemental-form-data";
import {
  PHS_FELLOWSHIP_FOLLOW_UP_ERRORS,
  PHS_FELLOWSHIP_FORM_CONFIG,
  PHS_FELLOWSHIP_FORM_MATCHER,
  PHS_FELLOWSHIP_REQUIRED_FIELD_ERRORS,
  verifyFellowshipPrefill,
} from "tests/e2e/apply/fixtures/phs-fellowship-supplemental-form-field-definitions";
import { RR_OTHER_PROJECT_INFO_FORM_CONFIG } from "tests/e2e/apply/fixtures/rr-other-project-information-field-definitions";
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

test.beforeEach(({ page: _ }, testInfo) => {
  skipNonChromeOnStaging(testInfo);
});

test(
  "PHS Fellowship Supplemental Form - empty and conditional errors",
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
      `/opportunity/${PHS_FELLOWSHIP_OPPORTUNITY.opportunityId}`,
      playwrightEnv.testOrgLabel,
    );
    const applicationUrl = page.url();

    await openForm(page, PHS_FELLOWSHIP_FORM_MATCHER);
    await saveForm(page, true);
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      PHS_FELLOWSHIP_REQUIRED_FIELD_ERRORS,
    );
    await verifyFormStatusOnApplication(
      page,
      "incomplete",
      PHS_FELLOWSHIP_FORM_MATCHER,
      applicationUrl,
    );

    // Each source can supply its answer before the applicant completes the rest of that form.
    await openForm(page, SF424_R_R_FORM_MATCHER);
    await fillFormPartial(
      testInfo,
      page,
      {
        applicationType: {
          type: "radiobutton",
          field: "Type of Application",
          selector:
            'input[name="application--application_type"][value="Resubmission"]',
        },
      },
      { applicationType: "Resubmission" },
    );
    await saveForm(page, true);
    await page.goto(applicationUrl);
    await openForm(page, RR_OTHER_PROJECT_INFO_FORM_CONFIG.formName);
    await fillFormPartial(
      testInfo,
      page,
      RR_OTHER_PROJECT_INFO_FORM_CONFIG.fields,
      { vertebrateAnimals: "Yes" },
    );
    await saveForm(page, true);
    await page.goto(applicationUrl);

    await openForm(page, PHS_FELLOWSHIP_FORM_MATCHER);
    await verifyFellowshipPrefill(page, "Resubmission");
    const { fields } = PHS_FELLOWSHIP_FORM_CONFIG;
    const data = buildPhsFellowshipHappyPathTestData(Date.now());
    await fillFormPartial(
      testInfo,
      page,
      {
        ...fields,
        registry_number_unavailable: {
          type: "checkbox",
          field: "Registry number unavailable",
          selector: "#registry_number_unavailable",
        },
        has_nrsa_support: {
          ...fields.has_nrsa_support,
          selector: 'input[name="has_nrsa_support"][value="false"]',
        },
      },
      {
        are_animals_euthanized: data.are_animals_euthanized,
        avma_consistent: data.avma_consistent,
        human_stem_cells: data.human_stem_cells,
        registry_number_unavailable: "Yes",
        degree_type: data.degree_type,
        field_of_training: data.field_of_training,
        has_nrsa_support: "No",
        concurrent_support: data.concurrent_support,
        is_us_citizen_or_national: data.is_us_citizen_or_national,
        "tuition--requested": data["tuition--requested"],
        "childcare--requested": data["childcare--requested"],
      },
    );
    await saveForm(page, true);
    await verifyFormStatusAfterSave(
      page,
      "incomplete",
      PHS_FELLOWSHIP_FOLLOW_UP_ERRORS,
    );
    await expect(page.locator("#registry_number_unavailable")).toBeChecked();
    await expect(
      page
        .locator("#registry_numbers")
        .getByRole("button", { name: /add another entry/i }),
    ).toBeDisabled();
    await verifyFormStatusOnApplication(
      page,
      "incomplete",
      PHS_FELLOWSHIP_FORM_MATCHER,
      applicationUrl,
    );
  },
);
