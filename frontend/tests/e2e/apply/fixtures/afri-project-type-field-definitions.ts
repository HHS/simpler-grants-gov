import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const AFRI_PROJECT_TYPE_FORM_MATCHER = /AFRI Project Type/i;

const SECTION = "Project and Grant Type";

// Each choice renders one radio per answer, named by the field. A configured selector wins
// over the fill value, so the definition names the answer to click.
const radio = (id: string, field: string, answer: string) => ({
  selector: `input[name="${id}"][value="${answer}"]`,
  printTestId: id,
  type: "radiobutton" as const,
  section: SECTION,
  field,
});

// Values sourced from:
// api/src/form_schema/forms/afri_project_type_generated/1/0/json_schema.json
export const fieldDefinitionsAFRIProjectType: FormFillFieldDefinitions = {
  projectType: radio("project_type", "Project Type", "Research"),
  grantType: radio(
    "grant--type",
    "Grant Type",
    "Food and Agriculture Science Enhancement (FASE)",
  ),
  faseType: radio("grant--fase_type", "FASE Grant Type", "Strengthening"),
  strengtheningType: radio(
    "grant--strengthening_type",
    "Strengthening Grant Type",
    "Strengthening Seed",
  ),
};

export const AFRI_PROJECT_TYPE_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "AFRI Project Type",
  omb: { ombNumber: "0524-0039", expirationDate: "08/31/2025" },
  fields: fieldDefinitionsAFRIProjectType,
} as const;

export const AFRI_PROJECT_TYPE_REQUIRED_FIELD_ERRORS: FieldError[] = [
  { fieldId: "project_type", message: "Project Type is required" },
  { fieldId: "grant--type", message: "Grant Type is required" },
];
