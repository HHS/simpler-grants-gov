import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";
import type { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";

export const PHS_398_MODULAR_BUDGET_FORM_MATCHER = /PHS 398 Modular Budget/i;
export const PHS_398_MODULAR_BUDGET_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: PHS_398_MODULAR_BUDGET_FORM_MATCHER,
  omb: { ombNumber: "0925-0001", expirationDate: "12/31/2027" },
  fields: {
    directCosts: {
      selector:
        'select[name="periods[0]--direct_costs_less_consortium_fand_a"]',
      type: "dropdown",
      field: "Direct costs",
    },
    consortium: {
      testId: "periods[0]--consortium_fand_a",
      type: "text",
      field: "Consortium",
    },
    agency: {
      testId: "periods[0]--cognizant_agency",
      type: "text",
      field: "Agency",
    },
    personnel: {
      selector: 'input[name="justifications--personnel-visible"][type="file"]',
      type: "file",
      field: "Personnel",
    },
  },
} as const;
export const PHS_398_MODULAR_BUDGET_REQUIRED_FIELD_ERRORS: FieldError[] = [
  {
    fieldId: "periods[0]--direct_costs_less_consortium_fand_a",
    message:
      "Direct Cost less Consortium Indirect (F&A) in Budget Period, Entry 1 is required",
  },
];
