import type { fieldDefinitionsSf424DMandatory } from "tests/e2e/apply/fixtures/sf424d-mandatory-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the SF-424D Mandatory assurances. Generates
 * unique values using a numeric suffix to prevent collisions across runs.
 */
export const buildSf424DMandatoryHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    title: `Director ${shortSuffix}`,
  } satisfies Partial<
    Record<keyof typeof fieldDefinitionsSf424DMandatory, string>
  >;
};

/**
 * Opportunity data for the SF-424D Mandatory assurances, generated from
 * forms/specs. Seeded as E2E-SF424DMANDG by build_automatic_opportunities.py and seed_local_db.py.
 * Imported by load-opportunity-config.ts to build the opportunity registry.
 */
export const SF424D_MANDATORY_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "18bb8a82-3c94-4ee6-a998-2d87bf3cc623",
  opportunityNumber: "E2E-SF424DMANDG-ORG-IND-01",
  formKey: "sf424dMandatory",
  expectedPrepopulatedFields: {},
  buildTestData: buildSf424DMandatoryHappyPathTestData,
};
