import type { fieldDefinitionsSF424D } from "tests/e2e/apply/fixtures/sf424d-field-definitions";
import type { fieldDefinitionsSf424DGenerated } from "tests/e2e/apply/fixtures/sf424d-generated-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";
import type { FormUnderTest } from "tests/e2e/utils/submission/scenarios-for-each-form";

/**
 * Happy-path test data builder for the SF-424D form.
 * Generates unique values using a numeric suffix to prevent collisions across runs.
 * signature and date_signed are excluded here since they're system
 * post-populated at submission time, not user-entered.
 */
export const buildSF424DHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    title: `Title ${shortSuffix}`,
    applicant_organization: `Org ${shortSuffix}`,
  } satisfies Partial<Record<keyof typeof fieldDefinitionsSF424D, string>>;
};

/**
 * Opportunity data for the hand-written SF-424D. Seeded as E2E-SF424D by
 * build_automatic_opportunities.py and seed_local_db.py.
 */
export const SF424D_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "abd9bce9-2b9b-46b8-b814-2c5cb7c5e88b",
  opportunityNumber: "E2E-SF424D-ORG-IND-01",
  formKey: "sf424d",
  // No opportunity-derived prepopulated fields in form_json.py
  expectedPrepopulatedFields: {},
  buildTestData: buildSF424DHappyPathTestData,
};

/**
 * Happy-path test data builder for the SF-424D generated from forms/specs.
 * Generates unique values using a numeric suffix to prevent collisions across runs.
 */
export const buildSF424DGeneratedHappyPathTestData = (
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
 * Opportunity data for the SF-424D generated from forms/specs. Seeded as E2E-SF424DG by
 * build_automatic_opportunities.py and seed_local_db.py.
 */
export const SF424D_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "9e160b0d-5e3e-4780-869f-a2b162f9bb9e",
  opportunityNumber: "E2E-SF424DG-ORG-IND-01",
  formKey: "sf424dGenerated",
  expectedPrepopulatedFields: {},
  buildTestData: buildSF424DGeneratedHappyPathTestData,
};

/**
 * SF-424D forms that the SF-424D specs run against.
 */
export const SF424D_OPPORTUNITIES: FormUnderTest[] = [
  {
    formLabel: "SF-424D",
    opportunityNumber: SF424D_OPPORTUNITY_DATA.opportunityNumber,
    formKey: SF424D_OPPORTUNITY_DATA.formKey,
  },
  {
    formLabel: "SF-424D (Generated)",
    opportunityNumber: SF424D_GENERATED_OPPORTUNITY_DATA.opportunityNumber,
    formKey: SF424D_GENERATED_OPPORTUNITY_DATA.formKey,
  },
];
