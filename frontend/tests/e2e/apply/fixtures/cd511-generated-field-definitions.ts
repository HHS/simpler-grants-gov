import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

// The hand-written form is named "CD511", so this matches only the generated form.
export const CD511_GENERATED_FORM_MATCHER = /CD511 Form/i;

const NAME = "signer--name";

const text = (testId: string, maxLength?: number) => ({
  testId,
  type: "text" as const,
  field: testId,
  maxLength,
});

// maxLength values sourced from:
// api/src/form_schema/forms/cd511_generated/1/0/json_schema.json
export const fieldDefinitionsCD511Generated: FormFillFieldDefinitions = {
  organizationName: text("organization_name", 60),
  awardNumber: text("award_number", 25),
  projectName: text("project_name", 60),
  prefix: text(`${NAME}--prefix`, 10),
  firstName: text(`${NAME}--first_name`, 35),
  middleName: text(`${NAME}--middle_name`, 25),
  lastName: text(`${NAME}--last_name`, 60),
  suffix: text(`${NAME}--suffix`, 10),
  title: text("signer--title", 45),
};

export const CD511_GENERATED_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "CD511 Form",
  omb: { ombNumber: null, expirationDate: null },
  fields: fieldDefinitionsCD511Generated,
} as const;

const required = (fieldId: string, message: string): FieldError => ({
  fieldId,
  message: `${message} is required`,
});

// An empty save leaves out the signer, so its errors come from the missing section. A
// name field gets "Name" first; the signer's title keeps its own label. Award Number and
// Project Name are each required until the other one is answered.
export const CD511_GENERATED_REQUIRED_FIELD_ERRORS: FieldError[] = [
  required("organization_name", "Name of Applicant"),
  required("award_number", "Award Number"),
  required("project_name", "Project Name"),
  required(`${NAME}--first_name`, "Name First Name"),
  required(`${NAME}--last_name`, "Name Last Name"),
  required("signer--title", "Title"),
];
