import type { FormDiff, Pinned } from "../harness/model.ts";
import { budgetTotalHelp, sharedBudgetHelp } from "./common.ts";

const oncePerPeriod: Pinned = {
  plan: 5,
  source: 1,
  category: "gap",
  reason:
    "The DAT counts one answer per period. The check counts answers across all five periods.",
};
const fourPerPeriod: Pinned = {
  plan: 20,
  source: 4,
  category: "gap",
  reason:
    "The check compares the DAT limit of four costs per period with the total across five periods. The form enforces four per period.",
};
const calculated: Pinned = {
  plan: "no",
  source: "yes",
  category: "intentional",
  reason:
    "Applicants enter the costs. SGG calculates this total before validation and writes it to XML, so a draft can omit it.",
};
const moduleMinimum: Pinned = {
  plan: null,
  source: 0,
  category: "gap",
  reason:
    "The menu starts at $0.00, as the XSD requires. The check cannot read a minimum from the menu choices.",
};
const moduleMaximum: Pinned = {
  plan: null,
  source: 999999999999.99,
  category: "upstream",
  reason:
    "DAT A-01-03 caps the menu at $250,000. The XSD allows up to $999,999,999,999.99. We follow the DAT.",
};
const rateLimit = (source: number): Pinned => ({
  plan: null,
  source,
  category: "gap",
  reason:
    "The rate pattern enforces the XSD range of 0 to 999.99. The check cannot infer numeric limits from a pattern.",
});
const agencyLength: Pinned = {
  plan: null,
  source: 0,
  category: "intentional",
  reason:
    "An optional agency name can be empty. The XSD spells out a minimum length of zero.",
};

export const DIFF: FormDiff = {
  slug: "phs-398-modular-budget",
  dat: {
    differingHelp: {
      "A-01-05": budgetTotalHelp(
        "Total direct costs (automatically calculated).",
        "Total direct costs for this budget period (auto-calculated).",
      ),
      "B-01-04": sharedBudgetHelp(
        "Enter the dollar amount of the base, for this indirect cost type.",
        "Enter the base amount for the indirect (F&A) type.",
      ),
      "B-01-05": sharedBudgetHelp(
        "Enter funds requested for this indirect cost type.",
        "Enter funds requested for the indirect (F&A) type.",
      ),
      "B-01-09": budgetTotalHelp(
        "Total indirect (F&A) costs (automatically calculated).",
        "Total indirect (F&A) costs for this budget period (auto-calculated).",
      ),
      "C-01-02": budgetTotalHelp(
        "Total direct and indirect (F&A) costs (automatically calculated).",
        "Total direct and indirect (F&A) costs requested for this budget period (auto-calculated).",
      ),
      "F-01-04": budgetTotalHelp(
        "Total direct costs (automatically calculated).",
        "Auto-calculated.",
      ),
      "F-01-05": budgetTotalHelp(
        "Total indirect (F&A) costs (automatically calculated).",
        "Auto-calculated.",
      ),
      "F-01-06": budgetTotalHelp(
        "Total direct and indirect (F&A) costs (automatically calculated).",
        "Auto-calculated.",
      ),
    },
    differingRules: {
      "1-5-2/maxOccurs": oncePerPeriod,
      "1-5-3/maxOccurs": oncePerPeriod,
      "A-01-03/maxOccurs": oncePerPeriod,
      "A-01-04/maxOccurs": oncePerPeriod,
      "A-01-05/maxOccurs": oncePerPeriod,
      "B-01-02/maxOccurs": fourPerPeriod,
      "B-01-03/maxOccurs": fourPerPeriod,
      "B-01-04/maxOccurs": fourPerPeriod,
      "B-01-05/maxOccurs": fourPerPeriod,
      "B-01-07/maxOccurs": oncePerPeriod,
      "B-01-08/maxOccurs": oncePerPeriod,
      "B-01-09/maxOccurs": oncePerPeriod,
      "C-01-02/maxOccurs": oncePerPeriod,
      "A-01-05/required": calculated,
      "C-01-02/required": calculated,
      "F-01-02/required": calculated,
      "F-01-04/required": calculated,
      "F-01-06/required": calculated,
    },
  },
  xsd: {
    differingRules: {
      "Periods/DirectCost/DirectCostLessConsortiumFandA/required": {
        plan: "yes",
        source: "no",
        category: "upstream",
        reason:
          "The XSD allows zero periods. The DAT starts with one period and only allows deletion when another period remains. A-01-03 requires the amount in each period.",
      },
      "Periods/DirectCost/DirectCostLessConsortiumFandA/minimum": moduleMinimum,
      "Periods/DirectCost/DirectCostLessConsortiumFandA/maximum": moduleMaximum,
      "Periods/IndirectCost/IndirectCostItems/IndirectCostTypeDescription/minLength":
        {
          plan: 1,
          source: 0,
          category: "upstream",
          reason:
            "DAT B-01-02 requires a description for every indirect cost. The XSD accepts an empty description.",
        },
      "Periods/IndirectCost/IndirectCostItems/IndirectCostTypeDescription/pattern":
        {
          plan: "\\S",
          source: null,
          category: "intentional",
          reason:
            "A description made of spaces would leave the reviewer unable to identify the cost.",
        },
      "Periods/IndirectCost/IndirectCostItems/IndirectCostRate/pattern": {
        plan: "^[0-9]{1,3}([.][0-9]{1,2})?$",
        source: null,
        category: "intentional",
        reason:
          "The XSD uses a decimal. SGG accepts a string with up to two decimal places, as DAT B-01-03 specifies.",
      },
      "Periods/IndirectCost/IndirectCostItems/IndirectCostRate/minimum":
        rateLimit(0),
      "Periods/IndirectCost/IndirectCostItems/IndirectCostRate/maximum":
        rateLimit(999.99),
      "Periods/IndirectCost/CognizantFederalAgency/minLength": agencyLength,
      "CummulativeBudgetInfo/EntirePeriodTotalCost/CumulativeDirectCostLessConsortiumFandA/required":
        calculated,
      "CummulativeBudgetInfo/EntirePeriodTotalCost/CumulativeTotalFundsRequestedDirectCosts/required":
        calculated,
      "CummulativeBudgetInfo/EntirePeriodTotalCost/CumulativeTotalFundsRequestedDirectIndirectCosts/required":
        calculated,
    },
  },
  jsonSchemaVsXsd: {
    differingRules: {
      "periods[].direct_costs_less_consortium_indirect/minimum": moduleMinimum,
      "periods[].direct_costs_less_consortium_indirect/maximum": moduleMaximum,
      "periods[].indirect_costs[].rate/minimum": rateLimit(0),
      "periods[].indirect_costs[].rate/maximum": rateLimit(999.99),
      "periods[].cognizant_agency/minLength": agencyLength,
      "totals.direct_costs_less_consortium_indirect/required": calculated,
      "totals.direct/required": calculated,
      "totals.total/required": calculated,
    },
  },
};
