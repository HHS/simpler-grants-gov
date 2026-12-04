import type { fieldDefinitionsUSDAAD3030 } from "tests/e2e/apply/fixtures/usda-ad-3030-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the USDA AD-3030. Generates unique values using a
 * numeric suffix to prevent collisions across runs. The radio definitions name the answer
 * to click, so their values only record it.
 */
export const buildUSDAAD3030HappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    applicantAddress: `${shortSuffix} Elevator Road, Ames, IA 50011`,
    taxIdNumber: "6789",
    applicantFelony: "No",
    unpaidFederalTax: "No",
    title: `Officer ${shortSuffix}`,
  } satisfies Partial<Record<keyof typeof fieldDefinitionsUSDAAD3030, string>>;
};

/**
 * Opportunity data for the USDA AD-3030, generated from forms/specs. Seeded as
 * E2E-AD3030G by build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry.
 */
export const USDA_AD_3030_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "d0013674-d923-4dba-ba54-bb6187b52fa5",
  opportunityNumber: "E2E-AD3030G-ORG-IND-01",
  formKey: "usdaAd3030Generated",
  expectedPrepopulatedFields: {},
  buildTestData: buildUSDAAD3030HappyPathTestData,
};
