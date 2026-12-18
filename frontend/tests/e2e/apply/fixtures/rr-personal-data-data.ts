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
