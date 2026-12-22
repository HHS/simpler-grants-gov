import path from "path";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

export const buildSbirSttrInformationHappyPathTestData = (
  suffix: number,
): Record<string, string> => ({
  agency: "Other",
  other_agency: `Agency ${toHappyPathSuffix(suffix)}`,
  sbc_control_id: "001234567",
  program_type: "Both",
  application_type: "Phase II",
  phase_i_letter_of_intent_number: "LOI-17",
  agency_topic_subtopic: "T123",
  eligibility_certification: "Yes",
  anticipated_personnel: "2",
  majority_venture_capital_owned: "No",
  faculty_or_student_owned: "No",
  federal_subcontracts_included: "Yes",
  laboratory_or_agency_names: "Example laboratory",
  hub_zone_located: "No",
  research_entirely_in_united_states: "Yes",
  equivalent_federal_work: "Yes",
  equivalent_work_agencies: "Example agency",
  disclosure_permitted: "No",
  taba_funds_requested: "No",
  commercialization_plan: path.resolve(
    __dirname,
    "../../test-upload-files/sample-upload-kb.pdf",
  ),
  phase_ii_awards_received: "No",
  principal_investigator_primary_employment: "No",
  appointment_and_minimum_effort_certified: "Yes",
  small_business_and_institution_work_shares_certified: "Yes",
  research_partner_uei: "EXAMPLE12345",
});

export const SBIR_STTR_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "d6310a13-d725-5af5-82b6-c1a3853b1a43",
  opportunityNumber: "E2E-SBIRG-ORG-IND-01",
  formKey: "sbirSttrGenerated",
  expectedPrepopulatedFields: {},
  buildTestData: buildSbirSttrInformationHappyPathTestData,
};
