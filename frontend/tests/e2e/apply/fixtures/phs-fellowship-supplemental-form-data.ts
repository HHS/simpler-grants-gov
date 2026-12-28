import path from "node:path";
import { RR_OTHER_PROJECT_INFO_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/rr-other-project-information-data";
import { SF424_R_R_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/sf424-r-r-data";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

const PDF = path.resolve(
  __dirname,
  "../../test-upload-files/sample-upload-kb.pdf",
);

export const PHS_FELLOWSHIP_REGISTRY_NUMBERS = ["0004", "0012"];
export const PHS_FELLOWSHIP_PRIOR_SUPPORT = {
  level: "Predoctoral",
  support_type: "Institutional",
  start_date: "2024-09-01",
  end_date: "2025-08-31",
  grant_number: "T32EX123456",
};

export const buildPhsFellowshipHappyPathTestData = (
  suffix: number,
): Record<string, string> => ({
  goals: PDF,
  training_activities: PDF,
  research_project_aims: PDF,
  research_project_strategy: PDF,
  responsible_conduct_of_research: PDF,
  are_animals_euthanized: "Yes",
  avma_consistent: "No",
  euthanasia_method_description: `See the method and justification in protocol ${toHappyPathSuffix(suffix)}.`,
  vertebrate_animals: PDF,
  human_stem_cells: "Yes",
  degree_type: "DOTH: Other Doctorate",
  other_degree_type_text: "DPhil",
  degree_date: "06/2029",
  field_of_training: "102 Bioinformatics",
  has_nrsa_support: "Yes",
  concurrent_support: "Yes",
  concurrent_support_description: PDF,
  is_us_citizen_or_national: "No",
  non_us_citizenship_status: "With a Temporary U.S. Visa",
  permanent_resident_by_award: "Yes",
  "tuition--requested": "Funds Requested",
  "tuition--year1": "8400.50",
  "tuition--year3": "8500.25",
  "childcare--requested": "Funds Requested",
  "childcare--year2": "1500.00",
  appendix: PDF,
});

export const PHS_FELLOWSHIP_OPPORTUNITY = {
  opportunityId: "1524e3f0-78a7-4d75-9733-bfebfec4debc",
  opportunityNumber: "E2E-PHSFSG-ORG-IND-01",
};

export const PHS_FELLOWSHIP_TOTALS = {
  "tuition--total": "16900.75",
  "childcare--total": "1500.00",
};

// Save both source forms before opening the Fellowship form.
export const PHS_FELLOWSHIP_FORMS: PrintViewFormData[] = [
  {
    ...SF424_R_R_GENERATED_OPPORTUNITY_DATA,
    ...PHS_FELLOWSHIP_OPPORTUNITY,
    expectedSectionHeading: "1. Type of Submission",
  },
  {
    ...RR_OTHER_PROJECT_INFO_GENERATED_OPPORTUNITY_DATA,
    ...PHS_FELLOWSHIP_OPPORTUNITY,
    expectedSectionHeading: "Human and animal oversight",
  },
  {
    ...PHS_FELLOWSHIP_OPPORTUNITY,
    formKey: "phsFellowshipGenerated",
    expectedSectionHeading: "Answers from other forms",
    expectedPrepopulatedFields: PHS_FELLOWSHIP_TOTALS,
    buildTestData: buildPhsFellowshipHappyPathTestData,
  },
];
