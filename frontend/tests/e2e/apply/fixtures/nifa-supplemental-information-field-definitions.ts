import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const NIFA_SUPPLEMENTAL_INFO_FORM_MATCHER =
  /NIFA Supplemental Information/i;

const text = (testId: string, maxLength: number, field: string) => ({
  testId,
  type: "text" as const,
  maxLength,
  field,
});

const dropdown = (id: string, field: string) => ({
  selector: `#${id}`,
  printTestId: id,
  type: "dropdown" as const,
  field,
});

// Values sourced from:
// api/src/form_schema/forms/nifa_supplemental_information_generated/1/0/json_schema.json
export const fieldDefinitionsNIFASupplementalInfo: FormFillFieldDefinitions = {
  programName: text("opportunity--program_name", 80, "Program Code Name"),
  programCode: text("opportunity--program_code", 5, "Program Code"),
  applicantType: dropdown("applicant--type", "3. Type of Applicant"),
  additionalType: dropdown(
    "applicant--additional_type",
    "4. Additional Applicant Types",
  ),
  // The checkbox group's boxes share the field's name. The selector picks one box by its
  // value, and the print view lists the checked types.
  supplementalTypes: {
    selector:
      'input[name="applicant--supplemental_types"][value="State Agricultural Experiment Station"]',
    printTestId: "applicant--supplemental_types",
    type: "checkbox",
    field: "5. Supplemental Applicant Types",
  },
  // A radio group renders one input per answer, named by the field. A configured selector
  // wins over the fill value, so the definition names the answer to click.
  hasAsapId: {
    selector: 'input[name="applicant--has_asap_id"][value="true"]',
    printTestId: "applicant--has_asap_id",
    type: "radiobutton",
    field: "ASAP ID",
  },
  asapRecipientId: {
    ...text("applicant--asap_recipient_id", 8, "ASAP Recipient ID"),
    dependsOn: { field: "hasAsapId", value: "Yes" },
  },
  keywords: text("keywords", 100, "Key Words"),
  researchOfConcern: {
    selector: 'input[name="research_of_concern"][value="false"]',
    printTestId: "research_of_concern",
    type: "radiobutton",
    field: "8. Research of Concern",
  },
};

export const NIFA_SUPPLEMENTAL_INFO_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "NIFA Supplemental Information",
  omb: { ombNumber: "0524-0039", expirationDate: "12/31/2028" },
  fields: fieldDefinitionsNIFASupplementalInfo,
} as const;

export const NIFA_SUPPLEMENTAL_INFO_REQUIRED_FIELD_ERRORS: FieldError[] = [
  {
    fieldId: "opportunity--program_name",
    message: "Program Code Name is required",
  },
  { fieldId: "opportunity--program_code", message: "Program Code is required" },
  { fieldId: "applicant--type", message: "3. Type of Applicant is required" },
  {
    fieldId: "applicant--has_asap_id",
    message:
      "Does the legal applicant have an active Automated Standard Application for Payments (ASAP) Recipient Identification Number for NIFA awards is required",
  },
  { fieldId: "keywords", message: "Key Words is required" },
  {
    fieldId: "research_of_concern",
    message:
      "Does the research described in this proposal include dual use research of concern or potentially dangerous gain of function research is required",
  },
];
