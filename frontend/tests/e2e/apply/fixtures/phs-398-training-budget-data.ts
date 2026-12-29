import path from "node:path";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

export const buildPhs398TrainingBudgetHappyPathTestData = (suffix: number) => ({
  budgetType: "Subaward/Consortium",
  subawardUei: "AB12CD34EF56",
  subawardName: `Institute ${suffix}`,
  startDate: "2027-07-01",
  endDate: "2028-06-30",
  undergraduateStipends: "12500.25",
  singleDegree: "2",
  dualDegree: "3",
  type2: "Off-site",
  funds2: "100.75",
  justification: path.resolve(
    "tests/e2e/test-upload-files/sample-upload-kb.pdf",
  ),
});

export const PHS_398_TRAINING_BUDGET_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "385b1772-e82c-553a-a393-6d84a0d6a841",
  opportunityNumber: "E2E-PHS398TBG-ORG-IND-01",
  formKey: "phs398TrainingBudgetGenerated",
  expectedPrepopulatedFields: {},
  buildTestData: buildPhs398TrainingBudgetHappyPathTestData,
  expectedSectionHeading: "PHS 398 Training Budget",
};
