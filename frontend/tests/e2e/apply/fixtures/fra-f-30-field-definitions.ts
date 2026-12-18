import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const FRA_F_30_FORM_MATCHER = /FRA F 30/i;

/** The field list the specs add one entry to before filling the form. */
export const FRA_F_30_PLACES = "places_of_performance";

const checkbox = (id: string) => ({
  selector: `input[name="${id}"]`,
  printTestId: id,
  type: "checkbox" as const,
  field: id,
});

// maxLength values sourced from:
// api/src/form_schema/forms/fra_f_30_generated/1/0/json_schema.json
export const fieldDefinitionsFRAF30: FormFillFieldDefinitions = {
  placeOfPerformance: {
    testId: `${FRA_F_30_PLACES}[0]`,
    type: "text",
    field: `${FRA_F_30_PLACES}[0]`,
    maxLength: 200,
  },
  workplacesNotIdentified: checkbox("workplaces_not_identified"),
  exceedsLobbyingThreshold: checkbox("exceeds_lobbying_threshold"),
  nameAndTitle: {
    testId: "signer--name_and_title",
    type: "text",
    field: "signer--name_and_title",
    maxLength: 200,
  },
};

export const FRA_F_30_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "FRA F 30",
  omb: { ombNumber: "2130-0615", expirationDate: "01/31/2028" },
  fields: fieldDefinitionsFRAF30,
} as const;

export const FRA_F_30_REQUIRED_FIELD_ERRORS: FieldError[] = [
  {
    fieldId: "signer--name_and_title",
    message: "Typed Name and Title is required",
  },
];
