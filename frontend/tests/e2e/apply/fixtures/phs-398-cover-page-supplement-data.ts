import path from "path";
import { RR_OTHER_PROJECT_INFO_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/rr-other-project-information-data";
import { SF424_R_R_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/sf424-r-r-data";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

const TEST_UPLOAD_FILE = path.resolve(
  __dirname,
  "../../test-upload-files/sample-upload-kb.pdf",
);

export const PHS_COVER_PAGE_SUPPLEMENT_OPPORTUNITY = {
  opportunityId: "db630bfc-db58-4678-9cd5-1c8a023250be",
  opportunityNumber: "E2E-PHS398CPSG-ORG-IND-01",
};

export const PHS_COVER_PAGE_SUPPLEMENT_ENTRIES = {
  "periods[0]--budget_period": "1",
  "periods[0]--anticipated_amount": "1250.50",
  "periods[0]--sources": "Workshop registration",
  "registry_numbers[0]": "0004",
};

export const buildPhs398CoverPageSupplementHappyPathTestData = (
  suffix: number,
): Record<string, string> => ({
  euthanized: "Yes",
  avmaConsistent: "No",
  justification: `The protocol for study ${toHappyPathSuffix(suffix)} requires a different method to preserve the samples.`,
  incomeAnticipated: "Yes",
  humanStemCells: "Yes",
  fetalTissue: "Yes",
  complianceAssurance: TEST_UPLOAD_FILE,
  sampleConsent: TEST_UPLOAD_FILE,
  inventions: "Yes",
  previouslyReported: "No",
  investigatorChanged: "Yes",
  formerFirstName: "Robin",
  formerLastName: "Chen",
  recipientChanged: "Yes",
  formerOrganization: "Easton Research Institute",
});

// Save both source forms before the supplement. Renewal enables the inventions
// and change questions, and R&R Other Project Information enables animal use.
export const PHS_COVER_PAGE_SUPPLEMENT_FORMS: PrintViewFormData[] = [
  {
    ...SF424_R_R_GENERATED_OPPORTUNITY_DATA,
    ...PHS_COVER_PAGE_SUPPLEMENT_OPPORTUNITY,
    formKey: "sf424RRRenewalGenerated",
    expectedSectionHeading: "1. Type of Submission",
    buildTestData: (suffix) => ({
      ...SF424_R_R_GENERATED_OPPORTUNITY_DATA.buildTestData(suffix),
      "application--application_type": "Renewal",
      "budget--funding_sources--program_income":
        PHS_COVER_PAGE_SUPPLEMENT_ENTRIES["periods[0]--anticipated_amount"],
    }),
  },
  {
    ...RR_OTHER_PROJECT_INFO_GENERATED_OPPORTUNITY_DATA,
    ...PHS_COVER_PAGE_SUPPLEMENT_OPPORTUNITY,
    expectedSectionHeading: "Human and animal oversight",
  },
  {
    ...PHS_COVER_PAGE_SUPPLEMENT_OPPORTUNITY,
    formKey: "phs398CoverPageSupplementGenerated",
    expectedSectionHeading: "Answers from other forms",
    expectedPrepopulatedFields: {},
    buildTestData: buildPhs398CoverPageSupplementHappyPathTestData,
  },
];
