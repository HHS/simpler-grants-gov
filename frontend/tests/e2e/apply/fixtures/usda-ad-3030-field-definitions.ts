import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const USDA_AD_3030_FORM_MATCHER = /USDA AD-3030/i;

const FELONY =
  "4A. Has the Applicant been convicted of a felony criminal violation under any Federal law in the 24 months preceding the date of application";
const UNPAID_TAX =
  "4B. Does the Applicant have any unpaid Federal tax liability that has been assessed, for which all judicial and administrative remedies have been exhausted or have lapsed, and that is not being paid in a timely manner pursuant to an agreement with the authority responsible for collecting the tax liability";

// A yes/no question renders one radio per answer, named by the field. A configured
// selector wins over the fill value, so the definition names the answer to click.
const no = (id: string) => ({
  selector: `input[name="${id}"][value="false"]`,
  printTestId: id,
  type: "radiobutton" as const,
  field: id,
});

// maxLength values sourced from:
// api/src/form_schema/forms/usda_ad_3030_generated/1/0/json_schema.json
export const fieldDefinitionsUSDAAD3030: FormFillFieldDefinitions = {
  organizationName: {
    testId: "organization_name",
    type: "text",
    field: "organization_name",
    maxLength: 140,
  },
  applicantAddress: {
    selector: "#applicant_address",
    printTestId: "applicant_address",
    type: "textarea",
    maxLength: 300,
    field: "applicant_address",
  },
  taxIdNumber: {
    testId: "tax_id_number",
    type: "text",
    field: "tax_id_number",
    maxLength: 4,
  },
  applicantFelony: no("applicant_felony"),
  unpaidFederalTax: no("unpaid_federal_tax"),
  title: {
    testId: "signer--title",
    type: "text",
    field: "signer--title",
    maxLength: 45,
  },
};

export const USDA_AD_3030_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "USDA AD-3030",
  fields: fieldDefinitionsUSDAAD3030,
} as const;

const required = (fieldId: string, message: string): FieldError => ({
  fieldId,
  message: `${message} is required`,
});

// An error drops the label's question mark and apostrophes.
export const USDA_AD_3030_REQUIRED_FIELD_ERRORS: FieldError[] = [
  required("organization_name", "1. Applicants Name"),
  required("applicant_address", "2. Applicants Address (Including Zip Code)"),
  required("tax_id_number", "3. Tax ID No. (Last 4 Digits)"),
  required("applicant_felony", FELONY),
  required("unpaid_federal_tax", UNPAID_TAX),
  required(
    "signer--title",
    "5B. Title/Relationship of the Individual if Signing in a Representative Capacity",
  ),
];
