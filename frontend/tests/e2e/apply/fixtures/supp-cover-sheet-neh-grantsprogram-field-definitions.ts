import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

// Matches the NEH Supplementary Cover Sheet link/heading on the application page
export const SUPP_COVER_SHEET_NEH_FORM_MATCHER =
  /Supplementary\s+Cover\s+Sheet\s+for\s+NEH\s+Grant\s+Programs/i;

// Required field validation errors for failure-path tests
export const SUPP_COVER_SHEET_NEH_REQUIRED_FIELD_ERRORS: FieldError[] = [
  { fieldId: "major_field", message: "Major Field of Study is required" },
  { fieldId: "organization_type", message: "Type is required" },
  {
    fieldId: "funding_group--outright_funds",
    message: "Outright Funds is required",
  },
  {
    fieldId: "funding_group--federal_match",
    message: "Federal Match is required",
  },
  {
    fieldId: "application_info--additional_funding",
    message: "Additional Funding is required",
  },
  {
    fieldId: "application_info--application_type",
    message: "Type of Application is required",
  },
  {
    fieldId: "primary_project_discipline",
    message: "Primary Project Discipline is required",
  },
];

// maxLength values sourced from:
// api/src/form_schema/forms/supplementary_neh_cover_sheet/1/0/form_json.py
// api/src/form_schema/shared/common_shared.py
export const fieldDefinitionsSuppCoverSheetNEH: FormFillFieldDefinitions = {
  // ********* Section 1 - Project Director *********
  major_field: {
    selector: "#major_field",
    type: "dropdown",
    section: "Project Director",
    field: "Major Field of Study",
  },

  // ********* Section 2 - Institution Information *********
  organization_type: {
    selector: "#organization_type",
    type: "dropdown",
    section: "Institution Information",
    field: "Type",
  },

  // ********* Section 3 - Project Funding *********
  "funding_group--outright_funds": {
    testId: "funding_group--outright_funds",
    type: "text",
    maxLength: 14, // common_shared.py.budget_monetary_amount
    section: "Project Funding",
    field: "Outright Funds",
  },
  "funding_group--federal_match": {
    testId: "funding_group--federal_match",
    type: "text",
    maxLength: 14, // common_shared.py.budget_monetary_amount
    section: "Project Funding",
    field: "Federal Match",
  },
  "funding_group--cost_sharing": {
    testId: "funding_group--cost_sharing",
    type: "text",
    maxLength: 14, // common_shared.py.budget_monetary_amount
    section: "Project Funding",
    field: "Cost Sharing",
  },

  // ********* Section 4 - Application Information *********
  // additional_funding is a radio button (boolean Yes/No)
  // getByText specifies which option to click; use type "radio" so it always fires
  "application_info--additional_funding": {
    getByText: "No",
    textExact: true,
    type: "radiobutton",
    section: "Application Information",
    field: "Additional Funding",
  },
  application_type: {
    selector: "#application_info--application_type",
    type: "dropdown",
    section: "Application Information",
    field: "Type of Application",
  },
  supplemental_grant_numbers: {
    testId: "application_info--supplemental_grant_numbers",
    type: "text",
    maxLength: 50, // FORM_JSON_SCHEMA.properties.application_info.properties.supplemental_grant_numbers
    section: "Application Information",
    field: "Supplemental Grant Numbers",
  },
  primary_project_discipline: {
    selector: "#primary_project_discipline",
    type: "dropdown",
    section: "Application Information",
    field: "Primary Project Discipline",
  },
  secondary_project_discipline: {
    selector: "#secondary_project_discipline",
    type: "dropdown",
    section: "Application Information",
    field: "Secondary Project Discipline",
  },
  tertiary_project_discipline: {
    selector: "#tertiary_project_discipline",
    type: "dropdown",
    section: "Application Information",
    field: "Tertiary Project Discipline",
  },
};

export const SUPP_COVER_SHEET_NEH_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "Supplementary Cover Sheet for NEH Grant Programs",
  omb: { ombNumber: "3136-0134", expirationDate: "10/31/2027" },
  fields: fieldDefinitionsSuppCoverSheetNEH,
} as const;
