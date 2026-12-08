import type { fieldDefinitionsSf424BGenerated } from "tests/e2e/apply/fixtures/sf424b-generated-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the SF-424B assurances. Generates
 * unique values using a numeric suffix to prevent collisions across runs.
 */
export const buildSf424BGeneratedHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    title: `Director ${shortSuffix}`,
  } satisfies Partial<
    Record<keyof typeof fieldDefinitionsSf424BGenerated, string>
  >;
};

/**
 * Opportunity data for the SF-424B assurances, generated from
 * forms/specs. Seeded as E2E-SF424BG by build_automatic_opportunities.py and seed_local_db.py.
 * Imported by load-opportunity-config.ts to build the opportunity registry.
 */
export const SF424B_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "28119664-7c2a-483b-ac37-ab790657ce7b",
  opportunityNumber: "E2E-SF424BG-ORG-IND-01",
  formKey: "sf424bGenerated",
  expectedPrepopulatedFields: {},
  buildTestData: buildSf424BGeneratedHappyPathTestData,
};
