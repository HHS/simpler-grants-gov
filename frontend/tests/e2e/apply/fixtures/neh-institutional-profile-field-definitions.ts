import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const NEH_INSTITUTIONAL_PROFILE_FORM_MATCHER =
  /NEH Institutional Profile/i;

// Each choice renders one radio per answer, named by the field. A configured selector wins
// over the fill value, so the definition names the answer to click.
const radio = (id: string, value: string, field: string) => ({
  selector: `input[name="${id}"][value="${value}"]`,
  printTestId: id,
  type: "radiobutton" as const,
  field,
});

// Values sourced from:
// api/src/form_schema/forms/neh_institutional_profile_generated/1/0/json_schema.json
export const fieldDefinitionsNEHInstitutionalProfile: FormFillFieldDefinitions =
  {
    operatingBudget: radio(
      "profile--operating_budget",
      "$250,000 - $749,999",
      "1. Operating Budget",
    ),
    fullTimeStaff: radio(
      "profile--full_time_staff",
      "3 - 10",
      "2. Full-Time Staff",
    ),
    partTimeStaff: radio(
      "profile--part_time_staff",
      "2 or less",
      "3. Part-Time Staff",
    ),
    volunteers: radio("profile--volunteers", "above 20", "4. Volunteers"),
    daysOpen: radio(
      "profile--days_open",
      "Less than 119",
      "5. Days Open per Year",
    ),
    previousApplications: radio(
      "previous_applications",
      "This application is the first submitted by the organization to this NEH program.",
      "6. Previous Applications",
    ),
  };

export const NEH_INSTITUTIONAL_PROFILE_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "NEH Institutional Profile",
  omb: { ombNumber: "3136-0134", expirationDate: "10/31/2027" },
  fields: fieldDefinitionsNEHInstitutionalProfile,
} as const;

export const NEH_INSTITUTIONAL_PROFILE_REQUIRED_FIELD_ERRORS: FieldError[] = [
  {
    fieldId: "profile--operating_budget",
    message:
      "1. Operating Budget: Indicate the size of the operating budget in the most recently completed fiscal year. is required",
  },
  {
    fieldId: "profile--full_time_staff",
    message:
      "2. Full-Time Staff: Indicate the number of full-time paid staff members. is required",
  },
  {
    fieldId: "profile--part_time_staff",
    message:
      "3. Part-Time Staff: Indicate the number of part-time paid staff members. is required",
  },
  {
    fieldId: "profile--volunteers",
    message: "4. Volunteers: Indicate the number of volunteers. is required",
  },
  {
    fieldId: "profile--days_open",
    message: "5. Days Open per Year is required",
  },
];
