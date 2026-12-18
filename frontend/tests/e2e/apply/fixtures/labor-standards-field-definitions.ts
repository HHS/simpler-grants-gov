import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const LABOR_STANDARDS_FORM_MATCHER = /Assurances as to Labor Standards/i;

// maxLength values sourced from:
// api/src/form_schema/forms/labor_standards_generated/1/0/json_schema.json
export const fieldDefinitionsLaborStandards: FormFillFieldDefinitions = {
  organizationName: {
    testId: "organization_name",
    type: "text",
    field: "organization_name",
    maxLength: 60,
  },
};

export const LABOR_STANDARDS_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "ASSURANCES AS TO LABOR STANDARDS",
  omb: { ombNumber: "3136-0134", expirationDate: "10/31/2027" },
  fields: fieldDefinitionsLaborStandards,
} as const;

export const LABOR_STANDARDS_REQUIRED_FIELD_ERRORS: FieldError[] = [
  { fieldId: "organization_name", message: "Institution Name is required" },
];
