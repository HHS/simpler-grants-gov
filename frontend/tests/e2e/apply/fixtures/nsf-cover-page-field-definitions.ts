import { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const NSF_COVER_PAGE_FORM_MATCHER = /NSF Cover Page/i;

const text = (testId: string, maxLength: number, field: string) => ({
  testId,
  type: "text" as const,
  maxLength,
  field,
});

// Values sourced from:
// api/src/form_schema/forms/nsf_cover_page_generated/1/0/json_schema.json
export const fieldDefinitionsNSFCoverPage: FormFillFieldDefinitions = {
  divisionCode: text("unit--division_code", 8, "Division Code"),
  divisionName: text("unit--division_name", 30, "Division Name"),
  programCode: text("unit--program_code", 6, "Program Code"),
  programName: text("unit--program_name", 30, "Program Name"),
  currentOrPreviousPI: {
    selector: "#current_or_previous_pi",
    printTestId: "current_or_previous_pi",
    type: "checkbox",
    field: "Current or previous PI",
  },
  dataManagementPlan: {
    selector:
      'input[name="attachments--data_management_plan-visible"][type="file"]',
    type: "file",
    field: "Data Management and Sharing Plan",
  },
  proposalType: {
    selector: "#proposal_type",
    printTestId: "proposal_type",
    type: "dropdown",
    field: "Type of Proposal (select one)",
  },
  aorNsfId: text("aor_nsf_id", 9, "NSF ID"),
};

export const NSF_COVER_PAGE_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: "NSF Cover Page",
  omb: { ombNumber: "3145-0058", expirationDate: "05/31/2027" },
  fields: fieldDefinitionsNSFCoverPage,
} as const;

export const NSF_COVER_PAGE_REQUIRED_FIELD_ERRORS: FieldError[] = [
  { fieldId: "unit--division_code", message: "Division Code is required" },
  { fieldId: "unit--program_code", message: "Program Code is required" },
  {
    fieldId: "attachments--data_management_plan",
    message: "Data Management and Sharing Plan is required",
  },
  {
    fieldId: "proposal_type",
    message: "Type of Proposal (select one) is required",
  },
  { fieldId: "aor_nsf_id", message: "NSF ID is required" },
];
