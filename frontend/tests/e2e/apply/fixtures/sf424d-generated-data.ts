import type { fieldDefinitionsSf424DGenerated } from "tests/e2e/apply/fixtures/sf424d-generated-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the SF-424D assurances. Generates
 * unique values using a numeric suffix to prevent collisions across runs.
 */
export const buildSf424DGeneratedHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    title: `Director ${shortSuffix}`,
  } satisfies Partial<
    Record<keyof typeof fieldDefinitionsSf424DGenerated, string>
  >;
};

/**
 * Opportunity data for the SF-424D assurances, generated from
 * forms/specs. Seeded as E2E-SF424DG by build_automatic_opportunities.py and seed_local_db.py.
 * Imported by load-opportunity-config.ts to build the opportunity registry.
 */
export const SF424D_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "9e160b0d-5e3e-4780-869f-a2b162f9bb9e",
  opportunityNumber: "E2E-SF424DG-ORG-IND-01",
  formKey: "sf424dGenerated",
  expectedPrepopulatedFields: {},
  buildTestData: buildSf424DGeneratedHappyPathTestData,
};
