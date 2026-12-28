import type { fieldDefinitionsLaborStandards } from "tests/e2e/apply/fixtures/labor-standards-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the Assurances as to Labor Standards. Generates unique
 * values using a numeric suffix to prevent collisions across runs. The signature and date
 * are filled in on submission.
 */
export const buildLaborStandardsHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Institution ${shortSuffix}`,
  } satisfies Partial<
    Record<keyof typeof fieldDefinitionsLaborStandards, string>
  >;
};

/**
 * Opportunity data for the Assurances as to Labor Standards, generated from forms/specs.
 * Seeded as E2E-LABSTDG by build_automatic_opportunities.py and seed_local_db.py. Imported
 * by load-opportunity-config.ts to build the opportunity registry.
 */
export const LABOR_STANDARDS_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "aa3eeea0-a6e7-4780-9ebb-5f01bcefcc79",
  opportunityNumber: "E2E-LABSTDG-ORG-IND-01",
  formKey: "laborStandardsGenerated",
  expectedPrepopulatedFields: {},
  buildTestData: buildLaborStandardsHappyPathTestData,
};
