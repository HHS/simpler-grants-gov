import type { fieldDefinitionsEDSF424Supplement } from "tests/e2e/apply/fixtures/ed-sf424-supplement-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

/**
 * Happy-path test data for the ED SF-424 Supplement: a new potential grantee with exempt human
 * subjects research, not subject to BABAA. `suffix` makes the project director's email unique
 * to the run.
 */
export const buildEDSF424SupplementHappyPathTestData = (
  suffix: number,
): Record<string, string> =>
  ({
    firstName: "Maria",
    lastName: "Chen",
    levelOfEffort: "25",
    street1: "400 Maryland Ave SW",
    city: "Washington",
    state: "DC: District of Columbia",
    zipCode: "202020001",
    country: "USA: UNITED STATES",
    phone: "202-555-0101",
    email: `maria.chen.${suffix}@example.edu`,
    gepaAssured: "Yes",
    gepaPageNumbers: "8-9",
    newPotentialGrantee: "Yes",
    humanSubjectsInvolved: "Yes",
    humanSubjectsExempt: "Yes",
    exemption1: "Yes",
    babaaApplicability:
      "This application does not include any infrastructure projects or activities and therefore IS NOT subject the BABAA domestic sourcing requirements.",
  }) satisfies Partial<
    Record<keyof typeof fieldDefinitionsEDSF424Supplement, string>
  >;

/**
 * Opportunity data for the ED SF-424 Supplement, generated from forms/specs. Seeded as
 * E2E-EDSUPG by build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry.
 */
export const ED_SF424_SUPPLEMENT_GENERATED_OPPORTUNITY_DATA: PrintViewFormData =
  {
    opportunityId: "f60a0521-5df2-43b8-b1d9-d2e80d922c90",
    opportunityNumber: "E2E-EDSUPG-ORG-IND-01",
    formKey: "edSf424SupplementGenerated",
    expectedPrepopulatedFields: {},
    buildTestData: buildEDSF424SupplementHappyPathTestData,
  };
