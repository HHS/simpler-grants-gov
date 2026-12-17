import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const SF424B_MANDATORY_FORM_MATCHER =
  /Assurances for Non-Construction Programs \(SF-424B - Mandatory\)/i;

const text = (testId: string, maxLength?: number) => ({
  testId,
  type: "text" as const,
  field: testId,
  maxLength,
});

// maxLength values sourced from:
// api/src/form_schema/forms/sf424b_mandatory_generated/1/0/json_schema.json
export const fieldDefinitionsSf424BMandatory: FormFillFieldDefinitions = {
  organizationName: text("organization_name", 60),
  title: text("signer--title", 45),
};

export const SF424B_MANDATORY_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "Assurances for Non-Construction Programs (SF-424B - Mandatory)",
  omb: { ombNumber: "4040-0007", expirationDate: "07/31/2028" },
  fields: fieldDefinitionsSf424BMandatory,
} as const;

const required = (fieldId: string, message: string): FieldError => ({
  fieldId,
  message: `${message} is required`,
});

// An empty save keeps an empty signer, so the title error names the field alone.
export const SF424B_MANDATORY_REQUIRED_FIELD_ERRORS: FieldError[] = [
  required("organization_name", "Applicant Organization"),
  required("signer--title", "Title"),
];
