import type { fieldDefinitionsSf424BRR } from "tests/e2e/apply/fixtures/sf424b-r-r-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the SF-424B (R&R) assurances. Generates
 * unique values using a numeric suffix to prevent collisions across runs.
 */
export const buildSf424BRRHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    title: `Director ${shortSuffix}`,
  } satisfies Partial<Record<keyof typeof fieldDefinitionsSf424BRR, string>>;
};

/**
 * Opportunity data for the SF-424B (R&R) assurances, generated from
 * forms/specs. Seeded as E2E-SF424BRRG by build_automatic_opportunities.py and seed_local_db.py.
 * Imported by load-opportunity-config.ts to build the opportunity registry.
 */
export const SF424B_R_R_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "44d8ef23-f7bb-4628-8f0a-77c2751a8aea",
  opportunityNumber: "E2E-SF424BRRG-ORG-IND-01",
  formKey: "sf424bRR",
  expectedPrepopulatedFields: {},
  buildTestData: buildSf424BRRHappyPathTestData,
};
