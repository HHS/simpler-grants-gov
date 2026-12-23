import type { fieldDefinitionsNEHInstitutionalProfile } from "tests/e2e/apply/fixtures/neh-institutional-profile-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

/**
 * Happy-path test data for the NEH Institutional Profile: an organization applying to this
 * NEH program for the first time. Every answer is a radio choice the field definition names,
 * so `suffix` changes nothing.
 */
export const buildNEHInstitutionalProfileHappyPathTestData = (
  _suffix: number,
): Record<string, string> =>
  ({
    operatingBudget: "$250,000 - $749,999",
    fullTimeStaff: "3 - 10",
    partTimeStaff: "2 or less",
    volunteers: "above 20",
    daysOpen: "Less than 119",
    previousApplications:
      "This application is the first submitted by the organization to this NEH program.",
  }) satisfies Partial<
    Record<keyof typeof fieldDefinitionsNEHInstitutionalProfile, string>
  >;

/**
 * Opportunity data for the NEH Institutional Profile, generated from forms/specs. Seeded as
 * E2E-NEHIPG by build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry.
 */
export const NEH_INSTITUTIONAL_PROFILE_GENERATED_OPPORTUNITY_DATA: PrintViewFormData =
  {
    opportunityId: "e5a857cf-6514-40f6-919d-14a30be155db",
    opportunityNumber: "E2E-NEHIPG-ORG-IND-01",
    formKey: "nehInstitutionalProfileGenerated",
    expectedPrepopulatedFields: {},
    buildTestData: buildNEHInstitutionalProfileHappyPathTestData,
  };
