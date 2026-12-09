import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const USDA_AD_1047_FORM_MATCHER = /USDA AD-1047/i;

const NAME = "signer--name";

const text = (testId: string, maxLength?: number) => ({
  testId,
  type: "text" as const,
  field: testId,
  maxLength,
});

// maxLength values sourced from:
// api/src/form_schema/forms/usda_ad_1047_generated/1/0/json_schema.json
export const fieldDefinitionsUSDAAD1047: FormFillFieldDefinitions = {
  organizationName: text("organization_name", 60),
  projectName: text("project_name", 60),
  prefix: text(`${NAME}--prefix`, 10),
  firstName: text(`${NAME}--first_name`, 35),
  middleName: text(`${NAME}--middle_name`, 25),
  lastName: text(`${NAME}--last_name`, 60),
  suffix: text(`${NAME}--suffix`, 10),
  title: text("signer--title", 45),
};

export const USDA_AD_1047_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "USDA AD-1047",
  fields: fieldDefinitionsUSDAAD1047,
} as const;

const required = (fieldId: string, message: string): FieldError => ({
  fieldId,
  message: `${message} is required`,
});

// An empty save leaves out the signer, so its errors come from the missing section. A
// name field gets "Name" first; the signer's title keeps its own label.
export const USDA_AD_1047_REQUIRED_FIELD_ERRORS: FieldError[] = [
  required("organization_name", "Organization Name"),
  required("project_name", "PR/Award Number or Project Name"),
  required(`${NAME}--first_name`, "Name First Name"),
  required(`${NAME}--last_name`, "Name Last Name"),
  required("signer--title", "Title"),
];
