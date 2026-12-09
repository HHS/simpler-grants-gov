import type { fieldDefinitionsSf424BMandatory } from "tests/e2e/apply/fixtures/sf424b-mandatory-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the SF-424B Mandatory assurances. Generates
 * unique values using a numeric suffix to prevent collisions across runs.
 */
export const buildSf424BMandatoryHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    title: `Director ${shortSuffix}`,
  } satisfies Partial<
    Record<keyof typeof fieldDefinitionsSf424BMandatory, string>
  >;
};

/**
 * Opportunity data for the SF-424B Mandatory assurances, generated from
 * forms/specs. Seeded as E2E-SF424BMANDG by build_automatic_opportunities.py and seed_local_db.py.
 * Imported by load-opportunity-config.ts to build the opportunity registry.
 */
export const SF424B_MANDATORY_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "52e85c6f-8685-4880-8096-e669e3f19d18",
  opportunityNumber: "E2E-SF424BMANDG-ORG-IND-01",
  formKey: "sf424bMandatory",
  expectedPrepopulatedFields: {},
  buildTestData: buildSf424BMandatoryHappyPathTestData,
};
