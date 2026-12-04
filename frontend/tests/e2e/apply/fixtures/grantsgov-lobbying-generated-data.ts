import type { fieldDefinitionsGrantsGovLobbyingGenerated } from "tests/e2e/apply/fixtures/grantsgov-lobbying-generated-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the Grants.gov Lobbying Form. Generates unique values using a
 * numeric suffix to prevent collisions across runs.
 */
export const buildGrantsGovLobbyingGeneratedHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    prefix: "Dr.",
    firstName: `First${shortSuffix}`,
    middleName: `Mid${shortSuffix}`,
    lastName: `Last${shortSuffix}`,
    suffix: "PhD",
    title: `Director ${shortSuffix}`,
  } satisfies Partial<
    Record<keyof typeof fieldDefinitionsGrantsGovLobbyingGenerated, string>
  >;
};

/**
 * Opportunity data for the Grants.gov Lobbying Form, generated from forms/specs. Seeded as
 * E2E-GGLOBG by build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry.
 */
export const GRANTSGOV_LOBBYING_GENERATED_OPPORTUNITY_DATA: PrintViewFormData =
  {
    opportunityId: "0813469f-c681-4071-b20c-841c75ab6d66",
    opportunityNumber: "E2E-GGLOBG-ORG-IND-01",
    formKey: "grantsGovLobbyingGenerated",
    expectedPrepopulatedFields: {},
    buildTestData: buildGrantsGovLobbyingGeneratedHappyPathTestData,
  };
