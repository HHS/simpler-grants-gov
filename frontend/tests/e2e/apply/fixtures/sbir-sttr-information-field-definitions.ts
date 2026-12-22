import type { FillFormConfig } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";

export const SBIR_STTR_FORM_MATCHER = /SBIR\/STTR Information/i;

const radio = (id: string, value: string, field: string) => ({
  selector: `input[name="${id}"][value="${value}"]`,
  printTestId: id,
  type: "radiobutton" as const,
  field,
});

const text = (id: string, field: string) => ({
  selector: `#${id}`,
  printTestId: id,
  type: "text" as const,
  field,
});

export const SBIR_STTR_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: SBIR_STTR_FORM_MATCHER,
  omb: { ombNumber: "4040-0001", expirationDate: "01/31/2029" },
  fields: {
    agency: radio(
      "application--agency",
      "Other",
      "Agency to which you are applying (select only one)",
    ),
    other_agency: text("application--other_agency", "Other Agency"),
    sbc_control_id: text("small_business--sbc_control_id", "SBC Control ID"),
    program_type: radio(
      "program--type",
      "Both",
      "Program Type (select only one)",
    ),
    application_type: radio(
      "application--application_type",
      "Phase II",
      "Application Type (select only one)",
    ),
    phase_i_letter_of_intent_number: text(
      "application--phase_i_letter_of_intent_number",
      "Phase I Letter of Intent Number",
    ),
    agency_topic_subtopic: text(
      "application--agency_topic_subtopic",
      "Agency Topic/Subtopic",
    ),
    eligibility_certification: radio(
      "small_business--eligibility_certification",
      "true",
      "1a. Do you certify that at the time of award your organization will meet the eligibility criteria for a small business as defined in the funding opportunity announcement?",
    ),
    anticipated_personnel: text(
      "small_business--anticipated_personnel",
      "1b. Anticipated Number of personnel to be employed at your organization at the time of award",
    ),
    majority_venture_capital_owned: radio(
      "small_business--majority_venture_capital_owned",
      "false",
      "1c. Is your small business majority owned by venture capital operating companies, hedge funds, or private equity firms?",
    ),
    faculty_or_student_owned: radio(
      "small_business--faculty_or_student_owned",
      "false",
      "1d. Is your small business a Faculty or Student-Owned entity?",
    ),
    federal_subcontracts_included: radio(
      "project--federal_subcontracts--answer",
      "true",
      "2. Does this application include subcontracts with Federal laboratories or any other Federal Government agencies?",
    ),
    laboratory_or_agency_names: text(
      "project--federal_subcontracts--laboratory_or_agency_names",
      "If yes, insert the names of the Federal laboratories/agencies",
    ),
    hub_zone_located: radio(
      "small_business--hub_zone_located",
      "false",
      "3. Are you located in a HUBZone?",
    ),
    research_entirely_in_united_states: radio(
      "project--domestic_research--answer",
      "true",
      "4. Will all research and development on the project be performed in its entirety in the United States?",
    ),
    equivalent_federal_work: radio(
      "project--equivalent_federal_work--answer",
      "true",
      "5. Has the applicant and/or Program Director/Principal Investigator submitted proposals for essentially equivalent work under other Federal program solicitations or received other Federal awards for essentially equivalent work?",
    ),
    equivalent_work_agencies: text(
      "project--equivalent_federal_work--agencies",
      "If yes, insert the names of the other Federal agencies",
    ),
    disclosure_permitted: radio(
      "project--disclosure_permitted",
      "false",
      "6. Disclosure Permission Statement: If this application does not result in an award, is the Government permitted to disclose the title of your proposed project, and the name, address, telephone number and email address of the official signing for the applicant organization to state-level economic development organizations that may be interested in contacting you for further information (e.g., possible collaborations, investment)?",
    ),
    taba_funds_requested: radio(
      "project--taba_funds_requested",
      "false",
      "7. Does the application include a request of SBIR or STTR funds for Technical and Business Assistance (TABA)? If yes, please follow the agency specific instructions to provide the budget request and justification. (Please answer no if you plan to use the agency TABA vendor, which does not require you to include a request for TABA funds in your application.)",
    ),
    commercialization_plan: {
      selector:
        'input[name="application--commercialization_plan-visible"][type="file"]',
      type: "file",
      field: "8. Commercialization Plan",
    },
    phase_ii_awards_received: radio(
      "program--phase_ii_awards_received",
      "false",
      "9. Have you received SBIR Phase II awards from the Federal Government? If yes, provide a company commercialization history in accordance with agency-specific instructions using this attachment",
    ),
    principal_investigator_primary_employment: radio(
      "program--principal_investigator_primary_employment",
      "false",
      "10. Will the Project Director/Principal Investigator have his/her primary employment with the small business at the time of award?",
    ),
    appointment_and_minimum_effort_certified: radio(
      "program--appointment_and_minimum_effort_certified",
      "true",
      "11. Please indicate whether the answer to BOTH of the following questions is TRUE: (1) Does the Project Director/Principal Investigator have a formal appointment or commitment either with the small business directly (as an employee or a contractor) OR as an employee of the Research Institution, which in turn has made a commitment to the small business through the STTR application process; AND (2) Will the Project Director/Principal Investigator devote at least 10% effort to the proposed project?",
    ),
    small_business_and_institution_work_shares_certified: radio(
      "program--small_business_and_institution_work_shares_certified",
      "true",
      "12. In the joint research and development proposed in this project, does the small business perform at least 40% of the work and the research institution named in the application perform at least 30% of the work?",
    ),
    research_partner_uei: text(
      "program--research_partner_uei",
      "13. Provide UEI of non-profit research partner for STTR",
    ),
  },
} satisfies FillFormConfig;

const required = (fieldId: string, title: string) => ({
  fieldId,
  message: `${title.replace("?", "")} is required`,
});

const fields = SBIR_STTR_FORM_CONFIG.fields;
export const SBIR_STTR_REQUIRED_FIELD_ERRORS = [
  fields.agency,
  fields.sbc_control_id,
  fields.program_type,
  fields.application_type,
  fields.eligibility_certification,
  fields.anticipated_personnel,
  fields.majority_venture_capital_owned,
  fields.faculty_or_student_owned,
  fields.federal_subcontracts_included,
  fields.hub_zone_located,
  fields.research_entirely_in_united_states,
  fields.equivalent_federal_work,
  fields.disclosure_permitted,
  fields.taba_funds_requested,
].map(({ printTestId, field }) => required(printTestId, field));

export const SBIR_STTR_FOLLOW_UP_ERRORS = [
  required("application--other_agency", "Other Agency"),
  required(
    "project--federal_subcontracts--laboratory_or_agency_names",
    "If yes, insert the names of the Federal laboratories/agencies",
  ),
  required(
    "project--domestic_research--explanation",
    "Explanation for work outside the United States",
  ),
  required(
    "project--equivalent_federal_work--agencies",
    "If yes, insert the names of the other Federal agencies",
  ),
  required("application--commercialization_plan", "8. Commercialization Plan"),
  required(
    "program--commercialization_history",
    "SBIR commercialization history",
  ),
  required(
    "program--research_partner_uei",
    "13. Provide UEI of non-profit research partner for STTR",
  ),
];
