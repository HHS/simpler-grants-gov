import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import type { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const PHS_398_TRAINING_BUDGET_FORM_MATCHER = /PHS 398 Training Budget/i;
export const PHS_398_TRAINING_BUDGET_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: PHS_398_TRAINING_BUDGET_FORM_MATCHER,
  omb: { ombNumber: "0925-0001", expirationDate: "12/31/2027" },
  fields: {
    budgetType: {
      selector: 'input[name="budget_type"][value="Subaward/Consortium"]',
      type: "radiobutton",
      field: "Budget type",
    },
    subawardUei: {
      testId: "organization--subaward_uei",
      type: "text",
      field: "Subaward UEI",
    },
    subawardName: {
      testId: "organization--subaward_name",
      type: "text",
      field: "Subaward name",
    },
    startDate: {
      testId: "periods[0]--start_date",
      type: "text",
      field: "Start date",
    },
    endDate: {
      testId: "periods[0]--end_date",
      type: "text",
      field: "End date",
    },
    undergraduateStipends: {
      testId: "periods[0]--undergraduate--stipends",
      type: "text",
      field: "Undergraduate stipends",
    },
    singleDegree: {
      testId: "periods[0]--predoc_single_degree--full_time",
      type: "text",
      field: "Single degree",
    },
    dualDegree: {
      testId: "periods[0]--predoc_dual_degree--full_time",
      type: "text",
      field: "Dual degree",
    },
    type2: {
      testId: "periods[0]--indirect_cost2--type",
      type: "text",
      field: "Type2",
    },
    funds2: {
      testId: "periods[0]--indirect_cost2--funds_requested",
      type: "text",
      field: "Funds2",
    },
    justification: {
      selector: 'input[name="justification-visible"][type="file"]',
      type: "file",
      field: "Justification",
    },
  },
} as const;
export const PHS_398_TRAINING_BUDGET_REQUIRED_FIELD_ERRORS: FieldError[] = [
  { fieldId: "budget_type", message: "Budget Type is required" },
  {
    fieldId: "periods[0]--start_date",
    message: "Start Date in Budget Period, Entry 1 is required",
  },
  {
    fieldId: "periods[0]--end_date",
    message: "End Date in Budget Period, Entry 1 is required",
  },
  { fieldId: "justification", message: "F. Budget Justification is required" },
];
