import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";

export const PHS_ASSIGNMENT_REQUEST_FORM_MATCHER =
  /PHS Assignment Request Form/i;

// Every text area renders with data-testid="textarea", so find each by its id instead.
const textArea = (id: string, section: string, field: string) => ({
  selector: `textarea#${id}`,
  printTestId: id,
  type: "textarea" as const,
  maxLength: 1000,
  section,
  field,
});

// The suggestion lists start empty, and fillForm can't add a list entry, so these cover
// the two text areas. The API's XML tests cover the numbered list elements.
// maxLength values sourced from:
// api/src/form_schema/forms/phs_assignment_request_generated/1/0/json_schema.json
export const fieldDefinitionsPHSAssignmentRequest: FormFillFieldDefinitions = {
  rationale: textArea(
    "rationale",
    "Rationale for assignment suggestions (optional)",
    "Explain why you think the suggestions are appropriate. If you contacted NIH staff, list their name(s).",
  ),
  reviewersToAvoid: textArea(
    "reviewers_to_avoid",
    "List individuals who should not review your application and why (optional)",
    "Individuals who should not review your application and why",
  ),
};

export const PHS_ASSIGNMENT_REQUEST_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "PHS Assignment Request Form",
  omb: { ombNumber: "0925-0001", expirationDate: "12/31/2027" },
  fields: fieldDefinitionsPHSAssignmentRequest,
} as const;
