import {
  PREFILL_SF424_R_R_OPPORTUNITY,
  withoutPrefilledFields,
} from "tests/e2e/apply/fixtures/prefill-opportunities-data";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

export const RR_PERSONAL_DATA_CO_DIRECTORS = [
  { firstName: "Alex", lastName: "Lane", ethnicity: "Hispanic or Latino" },
  { firstName: "Robin", lastName: "Chen", ethnicity: "Do Not Wish To Provide" },
];

export const buildRRPersonalDataHappyPathTestData = (
  suffix: number,
): Record<string, string> => ({
  firstName: "Avery",
  gender: "Female",
  ethnicity: "Non-Hispanic or Latino",
  lastName: `Example ${suffix}`,
});

export const RR_PERSONAL_DATA_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "34f51b1c-f338-569e-8df0-db9121de06b5",
  opportunityNumber: "E2E-RRPDG-ORG-IND-01",
  formKey: "rrPersonalDataGenerated",
  expectedPrepopulatedFields: {},
  buildTestData: buildRRPersonalDataHappyPathTestData,
};

/**
 * Opportunity data for the form on E2E-PREFILL-SF424RR, after the SF-424 (R&R). Prefill
 * copies the PD/PI's name from the SF-424 (R&R) and locks it, so the test data leaves it out.
 */
export const RR_PERSONAL_DATA_PREFILL_OPPORTUNITY_DATA: PrintViewFormData = {
  ...RR_PERSONAL_DATA_GENERATED_OPPORTUNITY_DATA,
  ...PREFILL_SF424_R_R_OPPORTUNITY,
  expectedPrepopulatedFields: {
    "project_director--name--first_name": /^PD FIRST \d+$/,
    "project_director--name--last_name": /^PD LAST \d+$/,
  },
  prefilledFields: ["firstName", "lastName"],
  buildTestData: withoutPrefilledFields(buildRRPersonalDataHappyPathTestData, [
    "firstName",
    "lastName",
  ]),
};
