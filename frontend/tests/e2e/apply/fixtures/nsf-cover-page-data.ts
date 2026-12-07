import path from "node:path";
import type { fieldDefinitionsNSFCoverPage } from "tests/e2e/apply/fixtures/nsf-cover-page-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

/**
 * Happy-path test data for the NSF Cover Page: a research proposal, which needs only the
 * Data Management and Sharing Plan. `suffix` makes the program name unique to the run.
 */
export const buildNSFCoverPageHappyPathTestData = (
  suffix: number,
): Record<string, string> =>
  ({
    divisionCode: "CMMI",
    divisionName: "Civil, Mechanical & Mfg",
    programCode: "1504",
    programName: `Program ${suffix}`,
    currentOrPreviousPI: "Yes",
    dataManagementPlan: path.resolve(
      "tests/e2e/test-upload-files/sample-upload-kb.pdf",
    ),
    proposalType: "Research",
    aorNsfId: "000123456",
  }) satisfies Partial<
    Record<keyof typeof fieldDefinitionsNSFCoverPage, string>
  >;

/**
 * Opportunity data for the NSF Cover Page, generated from forms/specs. Seeded as
 * E2E-NSFCPG by build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry. The closing date comes
 * from the seeded competition, so the spec checks only that it reads as a date.
 */
export const NSF_COVER_PAGE_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "5fd93971-e380-4eff-a833-037c8c1986e8",
  opportunityNumber: "E2E-NSFCPG-ORG-IND-01",
  formKey: "nsfCoverPageGenerated",
  expectedPrepopulatedFields: {
    "opportunity--number": "E2E-NSFCPG-ORG-IND-01",
    "opportunity--closing_date": /^(\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})$/,
  },
  buildTestData: buildNSFCoverPageHappyPathTestData,
};
