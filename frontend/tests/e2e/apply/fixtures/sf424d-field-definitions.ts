import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const SF424D_FORM_MATCHER =
  /SF\s*[-‑–—]?\s*424D|Assurances\s+for\s+Construction\s+Programs/i;

export const fieldDefinitionsSF424D: FormFillFieldDefinitions = {
  title: {
    testId: "title",
    type: "text",
    field: "Title",
  },
  applicant_organization: {
    testId: "applicant_organization",
    type: "text",
    field: "Applicant Organization",
  },
};

export const SF424D_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: SF424D_FORM_MATCHER,
  omb: { ombNumber: "4040-0009", expirationDate: "06/30/2028" },
  fields: fieldDefinitionsSF424D,
} as const;

// Required field validation errors for SF-424D
export const SF424D_REQUIRED_FIELD_ERRORS: FieldError[] = [
  { fieldId: "title", message: "Title is required" },
  {
    fieldId: "applicant_organization",
    message: "Applicant Organization is required",
  },
];
