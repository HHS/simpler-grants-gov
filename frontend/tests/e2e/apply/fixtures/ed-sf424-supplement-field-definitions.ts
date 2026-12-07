import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const ED_SF424_SUPPLEMENT_FORM_MATCHER = /ED SF424 Supplement/i;

const DIRECTOR = "contacts--project_director";
const SECTION = "1. Project Director";

const text = (id: string, field: string, maxLength?: number) => ({
  testId: id,
  type: "text" as const,
  section: SECTION,
  field,
  ...(maxLength ? { maxLength } : {}),
});

// Each choice renders one radio per answer, named by the field. A configured selector wins
// over the fill value, so the definition names the answer to click.
const radio = (id: string, value: string, field: string) => ({
  selector: `input[name="${id}"][value="${value}"]`,
  printTestId: id,
  type: "radiobutton" as const,
  field,
});

// Values sourced from:
// api/src/form_schema/forms/ed_sf424_supplement_generated/1/0/json_schema.json
export const fieldDefinitionsEDSF424Supplement: FormFillFieldDefinitions = {
  firstName: text(`${DIRECTOR}--name--first_name`, "First Name", 35),
  lastName: text(`${DIRECTOR}--name--last_name`, "Last Name", 60),
  levelOfEffort: text(
    `${DIRECTOR}--level_of_effort`,
    "Project Director Level of Effort",
  ),
  street1: text(`${DIRECTOR}--address--street1`, "Street 1", 55),
  city: text(`${DIRECTOR}--address--city`, "City", 35),
  state: {
    selector: `#${DIRECTOR}--address--state`,
    printTestId: `${DIRECTOR}--address--state`,
    type: "dropdown",
    section: SECTION,
    field: "State",
  },
  zipCode: text(`${DIRECTOR}--address--zip_code`, "Zip / Postal Code", 30),
  country: {
    selector: `#${DIRECTOR}--address--country`,
    printTestId: `${DIRECTOR}--address--country`,
    type: "dropdown",
    section: SECTION,
    field: "Country",
  },
  phone: text(`${DIRECTOR}--phone`, "Phone Number", 25),
  email: text(`${DIRECTOR}--email`, "Email Address", 60),
  gepaAssured: {
    selector: "#gepa_assurance--assured",
    printTestId: "gepa_assurance--assured",
    type: "checkbox",
    field: "2. GEPA Section 427 Assurance",
  },
  gepaPageNumbers: {
    testId: "gepa_assurance--page_numbers",
    type: "text",
    field: "2. Page Number(s)",
    maxLength: 255,
  },
  newPotentialGrantee: radio(
    "new_potential_grantee--answer",
    "Yes",
    "3a. New Potential Grantee",
  ),
  humanSubjectsInvolved: radio(
    "compliance--human_subjects--involved",
    "true",
    "4a. Human Subjects Research",
  ),
  humanSubjectsExempt: radio(
    "compliance--human_subjects--exempt",
    "true",
    "4b. All Research Exempt",
  ),
  exemption1: {
    selector: "#compliance--human_subjects--exemptions--exemption1",
    printTestId: "compliance--human_subjects--exemptions--exemption1",
    type: "checkbox",
    field: "Exemption 1",
  },
  babaaApplicability: radio(
    "babaa--applicability",
    "This application does not include any infrastructure projects or activities and therefore IS NOT subject the BABAA domestic sourcing requirements.",
    "5. BABAA",
  ),
};

export const ED_SF424_SUPPLEMENT_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "ED SF424 Supplement",
  omb: { ombNumber: "1894-0007", expirationDate: "06/30/2029" },
  fields: fieldDefinitionsEDSF424Supplement,
} as const;

export const ED_SF424_SUPPLEMENT_REQUIRED_FIELD_ERRORS: FieldError[] = [
  {
    fieldId: "compliance--human_subjects--involved",
    message:
      "a. Are any research activities involving human subjects planned at any time during the proposed Project Period is required",
  },
  {
    fieldId: `${DIRECTOR}--address--city`,
    message: "Address City is required",
  },
  {
    fieldId: `${DIRECTOR}--address--country`,
    message: "Address Country is required",
  },
  {
    fieldId: `${DIRECTOR}--address--street1`,
    message: "Address Street 1 is required",
  },
  { fieldId: `${DIRECTOR}--email`, message: "Email Address is required" },
  {
    fieldId: "gepa_assurance--assured",
    message:
      "I assure that the proposed project complies with the requirements in section 427 of the General Education Provisions Act (20 U.S.C. 1228a). Compliance can be found on the following page(s) of the application is required",
  },
  {
    fieldId: "gepa_assurance--page_numbers",
    message: "Page Number(s) is required",
  },
  {
    fieldId: `${DIRECTOR}--level_of_effort`,
    message:
      "Project Director Level of Effort (percentage of time devoted to grant) is required",
  },
  {
    fieldId: `${DIRECTOR}--name--first_name`,
    message: "Name First Name is required",
  },
  {
    fieldId: `${DIRECTOR}--name--last_name`,
    message: "Name Last Name is required",
  },
  {
    fieldId: `${DIRECTOR}--phone`,
    message: "Phone Number (give area code) is required",
  },
  {
    fieldId: "new_potential_grantee--answer",
    message:
      "a. Are you a new potential grantee as defined in the program competition’s NIA is required",
  },
];
