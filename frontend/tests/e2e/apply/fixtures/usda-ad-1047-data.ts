import type { fieldDefinitionsUSDAAD1047 } from "tests/e2e/apply/fixtures/usda-ad-1047-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the USDA AD-1047. Generates unique values using a
 * numeric suffix to prevent collisions across runs.
 */
export const buildUSDAAD1047HappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    projectName: `Project ${shortSuffix}`,
    prefix: "Dr.",
    firstName: `First${shortSuffix}`,
    middleName: `Mid${shortSuffix}`,
    lastName: `Last${shortSuffix}`,
    suffix: "PhD",
    title: `Director ${shortSuffix}`,
  } satisfies Partial<Record<keyof typeof fieldDefinitionsUSDAAD1047, string>>;
};

/**
 * Opportunity data for the USDA AD-1047, generated from forms/specs. Seeded as
 * E2E-AD1047G by build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry.
 */
export const USDA_AD_1047_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "3531aba5-87d9-46be-951c-166ff157d353",
  opportunityNumber: "E2E-AD1047G-ORG-IND-01",
  formKey: "usdaAd1047Generated",
  expectedPrepopulatedFields: {},
  buildTestData: buildUSDAAD1047HappyPathTestData,
};
