import path from "node:path";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

export const buildPhs398ModularBudgetHappyPathTestData = (suffix: number) => ({
  directCosts: "25000.00",
  consortium: "2500.50",
  agency: `University ${suffix}`,
  personnel: path.resolve("tests/e2e/test-upload-files/sample-upload-kb.pdf"),
});

export const PHS_398_MODULAR_BUDGET_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "b6815c9b-d40d-5d74-b3bc-3eaf006587dc",
  opportunityNumber: "E2E-PHS398MBG-ORG-IND-01",
  formKey: "phs398ModularBudgetGenerated",
  expectedPrepopulatedFields: {},
  buildTestData: buildPhs398ModularBudgetHappyPathTestData,
  expectedSectionHeading: "Budget Period",
};
