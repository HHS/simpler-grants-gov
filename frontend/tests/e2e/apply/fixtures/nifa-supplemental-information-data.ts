import type { fieldDefinitionsNIFASupplementalInfo } from "tests/e2e/apply/fixtures/nifa-supplemental-information-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

/**
 * Happy-path test data for the NIFA Supplemental Information: a land-grant university with
 * an ASAP ID, so every conditional answer shows. `suffix` makes the key words unique to the
 * run.
 */
export const buildNIFASupplementalInfoHappyPathTestData = (
  suffix: number,
): Record<string, string> =>
  ({
    programName: "Plant Health and Production",
    programCode: "A1101",
    applicantType: "H: Public/State Controlled Institution of Higher Education",
    additionalType: "1862 Land-Grant University",
    supplementalTypes: "State Agricultural Experiment Station",
    hasAsapId: "Yes",
    asapRecipientId: "1234567",
    keywords: `soil health, cover crops ${suffix}`,
    researchOfConcern: "No",
  }) satisfies Partial<
    Record<keyof typeof fieldDefinitionsNIFASupplementalInfo, string>
  >;

/**
 * Opportunity data for the NIFA Supplemental Information, generated from forms/specs.
 * Seeded as E2E-NIFASIG by build_automatic_opportunities.py and seed_local_db.py. Imported
 * by load-opportunity-config.ts to build the opportunity registry.
 */
export const NIFA_SUPPLEMENTAL_INFO_GENERATED_OPPORTUNITY_DATA: PrintViewFormData =
  {
    opportunityId: "9a155709-fb5b-4993-b46c-df800b4c4af8",
    opportunityNumber: "E2E-NIFASIG-ORG-IND-01",
    formKey: "nifaSupplementalInfoGenerated",
    expectedPrepopulatedFields: {
      "opportunity--number": "E2E-NIFASIG-ORG-IND-01",
      "opportunity--title":
        "E2E NIFA Supplemental Information (Generated) ORG IND OT01",
    },
    buildTestData: buildNIFASupplementalInfoHappyPathTestData,
  };
