import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const NEH_STATE_COUNCILS_FORM_MATCHER =
  /Supplementary Cover Sheet for NEH State Councils/i;

const dropdown = (id: string, field: string) => ({
  selector: `#${id}`,
  printTestId: id,
  type: "dropdown" as const,
  field,
});

// Values sourced from:
// api/src/form_schema/forms/neh_state_councils_cover_sheet_generated/1/0/json_schema.json
export const fieldDefinitionsNEHStateCouncils: FormFillFieldDefinitions = {
  fieldOfStudy: dropdown(
    "contacts--project_director--field_of_study",
    "Major Field of Study",
  ),
  organizationType: dropdown("applicant--type", "Organization Type"),
  // Each choice renders one radio per answer, named by the field. A configured selector
  // wins over the fill value, so the definition names the answer to click.
  applicationType: {
    selector: 'input[name="application--application_type"][value="Supplement"]',
    printTestId: "application--application_type",
    type: "radiobutton",
    field: "Type of Application",
  },
  priorAwardNumber: {
    testId: "application--prior_award_number",
    type: "text",
    maxLength: 50,
    field: "If supplement, list current grant number(s)",
    dependsOn: { field: "applicationType", value: "Supplement" },
  },
  // The form has one multi-select, so its combo box is the page's only one.
  disciplines: {
    testId: "combo-box-toggle",
    printTestId: "classification--disciplines",
    optionTestIdPrefix: "combo-box-option-",
    type: "combo-box-input",
    field: "Project Fields",
  },
};

export const NEH_STATE_COUNCILS_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "Supplementary Cover Sheet for NEH State Councils",
  omb: { ombNumber: "3136-0134", expirationDate: "10/31/2027" },
  fields: fieldDefinitionsNEHStateCouncils,
} as const;

export const NEH_STATE_COUNCILS_REQUIRED_FIELD_ERRORS: FieldError[] = [
  {
    fieldId: "contacts--project_director--field_of_study",
    message: "Major Field of Study is required",
  },
  { fieldId: "applicant--type", message: "Organization Type is required" },
  {
    fieldId: "application--application_type",
    message: "Type of Application is required",
  },
  {
    fieldId: "classification--disciplines",
    message: "Project Fields is required",
  },
];
