import type { FormDiff, Pinned } from "../harness/model.ts";

const once: Pinned = {
  plan: 5,
  source: 1,
  category: "gap",
  reason:
    "The DAT counts one answer per period. The check counts answers across all five periods.",
};
const indirect: Pinned = {
  plan: 5,
  source: 2,
  category: "gap",
  reason:
    "The check compares two cost slots per period with five occurrences of each slot across the budget. The form allows two costs per period.",
};
const selectedUei: Pinned = {
  plan: "no",
  source: "yes",
  category: "gap",
  reason:
    "The XML requires one UEI. Project budgets use the applicant UEI. Only subawards require a partner UEI.",
};
const date: Pinned = {
  plan: "yes",
  source: "no",
  category: "upstream",
  reason:
    "The DAT starts with one period and requires both dates before applicants can add another. The XSD allows zero periods but requires both dates in every period provided.",
};
const rateLimit = (source: number): Pinned => ({
  plan: null,
  source,
  category: "gap",
  reason:
    "The rate pattern enforces the XSD range of 0 to 999.99. The check cannot infer numeric limits from a pattern.",
});
const rate: Pinned = {
  plan: "^[0-9]{1,3}([.][0-9]{1,2})?$",
  source: null,
  category: "intentional",
  reason:
    "The DAT specifies up to two decimal places. SGG uses a string to preserve the entered digits.",
};
const cost: Pinned = {
  plan: "\\S",
  source: null,
  category: "intentional",
  reason:
    "A description made of spaces would leave the reviewer unable to identify the cost.",
};
export const DIFF: FormDiff = {
  slug: "phs-398-training-budget",
  dat: {
    differingHelp: {
      "1-07": {
        plan: "This field uses the Unique Entity Identifier (UEI) for the applicant on this application.",
        source:
          "This is the UEI of the organization. Prepopulated from the R&R SF424.",
        category: "intentional",
        reason:
          "SGG fills the UEI from the application even when there is no R&R cover.",
      },
      "1-08": {
        plan: 'Check "Project" if the budget requested is for the primary applicant organization. Check "Subaward/Consortium" if the budget requested is for subawardee/consortium organization(s).',
        source: null,
        category: "intentional",
        reason:
          "The DAT explains the two radio choices in separate rows. The form displays those instructions together above the choices.",
      },
      "1-09": {
        plan: "Enter the legal name of the organization.",
        source:
          "If this is the project budget, the organization name is pre-populated from the R&R SF424. If this is a subaward/consortium budget, enter the legal name of the applicant that will undertake the assistance activity.",
        category: "intentional",
        reason:
          "Item 1-09 describes both budget types. The form shows only the relevant instruction for a copied Project name, a manually entered Project name, or a subaward name.",
      },
    },
    differingRules: {
      "1-10/maxOccurs": once,
      "1-11/maxOccurs": once,
      "A-01-1/maxOccurs": once,
      "A-01-2/maxOccurs": once,
      "A-01-3/maxOccurs": once,
      "A-01-4/maxOccurs": once,
      "A-01-6/maxOccurs": once,
      "A-01-7/maxOccurs": once,
      "A-02-1/maxOccurs": once,
      "A-02-2/maxOccurs": once,
      "A-02-3/maxOccurs": once,
      "A-02-4/maxOccurs": once,
      "A-03-1/maxOccurs": once,
      "A-03-2/maxOccurs": once,
      "A-03-3/maxOccurs": once,
      "A-03-4/maxOccurs": once,
      "A-04-1/maxOccurs": once,
      "A-04-2/maxOccurs": once,
      "A-04-3/maxOccurs": once,
      "A-04-4/maxOccurs": once,
      "A-06-01/maxOccurs": once,
      "A-06-02/maxOccurs": once,
      "A-06-03/maxOccurs": once,
      "A-06-04/maxOccurs": once,
      "A-06-05/maxOccurs": once,
      "A-06-06/maxOccurs": once,
      "A-06-07/maxOccurs": once,
      "A-06-08/maxOccurs": once,
      "A-06-09/maxOccurs": once,
      "A-06-10/maxOccurs": once,
      "A-06-11/maxOccurs": once,
      "A-06-12/maxOccurs": once,
      "A-07-01/maxOccurs": once,
      "A-07-02/maxOccurs": once,
      "A-07-03/maxOccurs": once,
      "A-07-04/maxOccurs": once,
      "A-07-05/maxOccurs": once,
      "A-07-06/maxOccurs": once,
      "A-07-07/maxOccurs": once,
      "A-07-08/maxOccurs": once,
      "A-07-09/maxOccurs": once,
      "A-07-10/maxOccurs": once,
      "A-07-11/maxOccurs": once,
      "A-07-12/maxOccurs": once,
      "A-08-01/maxOccurs": once,
      "A-08-02/maxOccurs": once,
      "A-08-03/maxOccurs": once,
      "A-08-04/maxOccurs": once,
      "A-08-05/maxOccurs": once,
      "A-08-06/maxOccurs": once,
      "A-08-07/maxOccurs": once,
      "A-08-08/maxOccurs": once,
      "A-08-09/maxOccurs": once,
      "A-08-10/maxOccurs": once,
      "A-08-11/maxOccurs": once,
      "A-08-12/maxOccurs": once,
      "A-09-1/maxOccurs": once,
      "A-09-2/maxOccurs": once,
      "A-09-3/maxOccurs": once,
      "A-09-4/maxOccurs": once,
      "A-10-1/maxOccurs": once,
      "A-10-2/maxOccurs": once,
      "A-11/maxOccurs": once,
      "B-1/maxOccurs": once,
      "B-2/maxOccurs": once,
      "B-3/maxOccurs": once,
      "B-4/maxOccurs": once,
      "B-5/maxOccurs": once,
      "C-0/maxOccurs": once,
      "D-1/maxOccurs": indirect,
      "D-2/maxOccurs": indirect,
      "D-3/maxOccurs": indirect,
      "D-4/maxOccurs": indirect,
      "D-5/maxOccurs": once,
      "E-0/maxOccurs": once,
    },
  },
  xsd: {
    differingRules: {
      "SAMUEI/required": { ...selectedUei, plan: "conditional" },
      "BudgetYear/PeriodStartDate/required": date,
      "BudgetYear/PeriodEndDate/required": date,
      "BudgetJustification/required": {
        plan: "yes",
        source: "no",
        category: "upstream",
        reason:
          "The DAT requires one PDF for the project. The XSD permits omission.",
      },
      "BudgetYear/IndirectCostType1/pattern": cost,
      "BudgetYear/IndirectCostRate1/pattern": rate,
      "BudgetYear/IndirectCostRate1/minimum": rateLimit(0),
      "BudgetYear/IndirectCostRate1/maximum": rateLimit(999.99),
      "BudgetYear/IndirectCostType2/pattern": cost,
      "BudgetYear/IndirectCostRate2/pattern": rate,
      "BudgetYear/IndirectCostRate2/minimum": rateLimit(0),
      "BudgetYear/IndirectCostRate2/maximum": rateLimit(999.99),
    },
  },
  jsonSchemaVsXsd: {
    differingRules: {
      "organization.uei/required": selectedUei,
      "organization.subaward_uei/required": selectedUei,
      "periods[].indirect_cost1.rate/minimum": rateLimit(0),
      "periods[].indirect_cost1.rate/maximum": rateLimit(999.99),
      "periods[].indirect_cost2.rate/minimum": rateLimit(0),
      "periods[].indirect_cost2.rate/maximum": rateLimit(999.99),
    },
  },
};
