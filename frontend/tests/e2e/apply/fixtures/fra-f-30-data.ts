import type { fieldDefinitionsFRAF30 } from "tests/e2e/apply/fixtures/fra-f-30-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the FRA F 30. Generates unique values using a numeric
 * suffix to prevent collisions across runs. The specs add one place of performance before
 * filling the form.
 */
export const buildFRAF30HappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    placeOfPerformance: `${shortSuffix} Rail Yard Road, Altoona, PA 16601`,
    workplacesNotIdentified: "true",
    exceedsLobbyingThreshold: "true",
    nameAndTitle: `Official ${shortSuffix}, Chief Financial Officer`,
  } satisfies Partial<Record<keyof typeof fieldDefinitionsFRAF30, string>>;
};

/**
 * Opportunity data for the FRA F 30, generated from forms/specs. Seeded as E2E-FRAF30G by
 * build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry.
 */
export const FRA_F_30_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "a7951eec-d268-4bb1-a34d-2caea9af2a44",
  opportunityNumber: "E2E-FRAF30G-ORG-IND-01",
  formKey: "fraF30Generated",
  expectedPrepopulatedFields: {},
  buildTestData: buildFRAF30HappyPathTestData,
};
