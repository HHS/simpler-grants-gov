import type { fieldDefinitionsSf424BIndividual } from "tests/e2e/apply/fixtures/sf424b-individual-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the SF-424B Individual assurances. Generates
 * unique values using a numeric suffix to prevent collisions across runs.
 */
export const buildSf424BIndividualHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    title: `Director ${shortSuffix}`,
  } satisfies Partial<
    Record<keyof typeof fieldDefinitionsSf424BIndividual, string>
  >;
};

/**
 * Opportunity data for the SF-424B Individual assurances, generated from
 * forms/specs. Seeded as E2E-SF424BINDG by build_automatic_opportunities.py and seed_local_db.py.
 * Imported by load-opportunity-config.ts to build the opportunity registry.
 */
export const SF424B_INDIVIDUAL_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "ed47f825-9c38-4249-a589-84df5552a985",
  opportunityNumber: "E2E-SF424BINDG-ORG-IND-01",
  formKey: "sf424bIndividual",
  expectedPrepopulatedFields: {},
  buildTestData: buildSf424BIndividualHappyPathTestData,
};
