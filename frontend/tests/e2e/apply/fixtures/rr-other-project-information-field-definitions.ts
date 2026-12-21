import type { FillFormConfig } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";

export const RR_OTHER_PROJECT_INFO_FORM_MATCHER =
  /Research And Related Other Project Information/i;

const radio = (id: string, field: string, answer: boolean) => ({
  selector: `input[name="${id}"][value="${answer}"]`,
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

export const RR_OTHER_PROJECT_INFO_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: RR_OTHER_PROJECT_INFO_FORM_MATCHER,
  omb: { ombNumber: "4040-0001", expirationDate: "01/31/2029" },
  fields: {
    humanSubjects: radio(
      "human_subjects--involved",
      "1. Are Human Subjects Involved?",
      true,
    ),
    exempt: radio(
      "human_subjects--exempt",
      "Is the Project Exempt from Federal regulations?",
      false,
    ),
    irbPending: radio(
      "human_subjects--irb_pending",
      "If no, is the IRB review Pending?",
      false,
    ),
    irbApprovalDate: {
      type: "date",
      field: "IRB Approval Date",
      printTestId: "human_subjects--irb_approval_date",
    },
    humanAssurance: text(
      "human_subjects--assurance_number",
      "Human Subject Assurance Number",
    ),
    vertebrateAnimals: radio(
      "vertebrate_animals--used",
      "2. Are Vertebrate Animals Used?",
      true,
    ),
    iacucPending: radio(
      "vertebrate_animals--iacuc_pending",
      "Is the IACUC review Pending?",
      false,
    ),
    iacucApprovalDate: {
      type: "date",
      field: "IACUC Approval Date",
      printTestId: "vertebrate_animals--iacuc_approval_date",
    },
    animalAssurance: text(
      "vertebrate_animals--assurance_number",
      "Animal Welfare Assurance Number",
    ),
    proprietaryInformation: radio(
      "proprietary_information_included",
      "3. Is proprietary/privileged information included in the application?",
      false,
    ),
    environmentalImpact: radio(
      "environmental_impact--answer",
      "4.a. Does this Project Have an Actual or Potential Impact - positive or negative - on the environment?",
      true,
    ),
    impactExplanation: text(
      "environmental_impact--explanation",
      "4.b. If yes, please explain",
    ),
    assessment: radio(
      "environmental_impact--assessment_or_exemption--answer",
      "4.c. If this project has an actual or potential impact on the environment, has an exemption been authorized or an environmental assessment (EA) or environmental impact statement (EIS) been performed?",
      true,
    ),
    assessmentExplanation: text(
      "environmental_impact--assessment_or_exemption--explanation",
      "4.d. If yes, please explain",
    ),
    historicSite: radio(
      "historic_site--answer",
      "5. Is the research performance site designated, or eligible to be designated, as a historic place?",
      true,
    ),
    historicExplanation: text(
      "historic_site--explanation",
      "5.a. If yes, please explain",
    ),
    internationalActivities: radio(
      "international_activities--answer",
      "6. Does this project involve activities outside of the United States or partnerships with international collaborators?",
      true,
    ),
    countries: text(
      "international_activities--countries",
      "6.a. If yes, identify countries",
    ),
    internationalExplanation: text(
      "international_activities--explanation",
      "6.b. Optional Explanation",
    ),
    projectNarrative: {
      selector: 'input[name="project_narrative-visible"][type="file"]',
      type: "file",
      field: "Project Narrative",
    },
    otherAttachments: {
      selector: 'input[name="other_attachments-visible"][type="file"]',
      type: "file",
      field: "Other Attachments",
    },
  },
} satisfies FillFormConfig;

export const RR_OTHER_PROJECT_INFO_REQUIRED_FIELD_ERRORS = [
  {
    fieldId: "human_subjects--involved",
    message: "1. Are Human Subjects Involved is required",
  },
  {
    fieldId: "vertebrate_animals--used",
    message: "2. Are Vertebrate Animals Used is required",
  },
  {
    fieldId: "proprietary_information_included",
    message:
      "3. Is proprietary/privileged information included in the application is required",
  },
  {
    fieldId: "environmental_impact--answer",
    message:
      "4.a. Does this Project Have an Actual or Potential Impact - positive or negative - on the environment is required",
  },
  {
    fieldId: "historic_site--answer",
    message:
      "5. Is the research performance site designated, or eligible to be designated, as a historic place is required",
  },
  {
    fieldId: "international_activities--answer",
    message:
      "6. Does this project involve activities outside of the United States or partnerships with international collaborators is required",
  },
];

export const RR_OTHER_PROJECT_INFO_FOLLOW_UP_ERRORS = [
  {
    fieldId: "human_subjects--irb_approval_date",
    message: "IRB Approval Date is required",
  },
  {
    fieldId: "vertebrate_animals--iacuc_approval_date",
    message: "IACUC Approval Date is required",
  },
  {
    fieldId: "vertebrate_animals--assurance_number",
    message: "Animal Welfare Assurance Number is required",
  },
  {
    fieldId: "environmental_impact--explanation",
    message: "4.b. If yes, please explain is required",
  },
  {
    fieldId: "environmental_impact--assessment_or_exemption--explanation",
    message: "4.d. If yes, please explain is required",
  },
  {
    fieldId: "historic_site--explanation",
    message: "5.a. If yes, please explain is required",
  },
  {
    fieldId: "international_activities--countries",
    message: "6.a. If yes, identify countries is required",
  },
];

export const RR_OTHER_PROJECT_INFO_EXEMPTION_ERRORS = [
  {
    fieldId: "human_subjects--exemption_numbers",
    message: "Exemption number is required",
  },
];

export const RR_OTHER_PROJECT_INFO_EXEMPT_YES = radio(
  "human_subjects--exempt",
  "Is the Project Exempt from Federal regulations?",
  true,
);
