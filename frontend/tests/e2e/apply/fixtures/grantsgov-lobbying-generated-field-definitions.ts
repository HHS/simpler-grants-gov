import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

// The hand-written form has the same name, so each opportunity has only one of the two.
export const GRANTSGOV_LOBBYING_GENERATED_FORM_MATCHER =
  /Grants\.gov Lobbying Form/i;

const NAME = "signer--name";

const text = (testId: string, maxLength?: number) => ({
  testId,
  type: "text" as const,
  field: testId,
  maxLength,
});

// maxLength values sourced from:
// api/src/form_schema/forms/grants_gov_lobbying_generated/1/0/json_schema.json
export const fieldDefinitionsGrantsGovLobbyingGenerated: FormFillFieldDefinitions =
  {
    organizationName: text("organization_name", 60),
    prefix: text(`${NAME}--prefix`, 10),
    firstName: text(`${NAME}--first_name`, 35),
    middleName: text(`${NAME}--middle_name`, 25),
    lastName: text(`${NAME}--last_name`, 60),
    suffix: text(`${NAME}--suffix`, 10),
    title: text("signer--title", 45),
  };

export const GRANTSGOV_LOBBYING_GENERATED_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "Grants.gov Lobbying Form",
  omb: { ombNumber: "4040-0013", expirationDate: "06/30/2028" },
  fields: fieldDefinitionsGrantsGovLobbyingGenerated,
} as const;

const required = (fieldId: string, message: string): FieldError => ({
  fieldId,
  message: `${message} is required`,
});

// An empty save leaves out the signer, so its errors come from the missing section. A
// name field gets "Name" first; the signer's title keeps its own label.
// The page drops apostrophes from error text.
export const GRANTSGOV_LOBBYING_GENERATED_REQUIRED_FIELD_ERRORS: FieldError[] =
  [
    required("organization_name", "Applicants Organization"),
    required(`${NAME}--first_name`, "Name First Name"),
    required(`${NAME}--last_name`, "Name Last Name"),
    required("signer--title", "Title"),
  ];
