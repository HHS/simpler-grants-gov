import type { FormDiff, Pinned } from "../harness/model.ts";
import { budgetTotalHelp } from "./common.ts";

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
const groupHelp = (plan: string, source: string): Pinned => ({
  plan,
  source,
  category: "intentional",
  reason:
    "The form uses the same help for every group of trainees. The DAT adds the group's name, which the form shows in the heading above the field.",
});

const levelHelp = (plan: string, source: string): Pinned => ({
  plan,
  source,
  category: "intentional",
  reason:
    "The form uses the same help for every stipend level. The DAT adds the group of trainees and the level. The form shows the group in a heading and the level in the field's label.",
});

/** Records for the four fields that every group of trainees has in a budget period. */
const traineeHelp = (
  group: string,
  [fullTime, shortTerm, stipends, tuition]: [string, string, string, string],
): Record<string, Pinned> => ({
  [fullTime]: groupHelp(
    "Enter the number of full time trainees.",
    `Enter number of ${group}, full time trainees.`,
  ),
  [shortTerm]: groupHelp(
    "Enter the number of short term trainees.",
    `Enter number of ${group}, short term trainees.`,
  ),
  [stipends]: groupHelp(
    "Enter the dollar amount of stipends requested.",
    `Enter the dollar amount of ${group} stipends requested.`,
  ),
  [tuition]: groupHelp(
    "Enter the dollar amount of tuition and fees requested.",
    `Enter the dollar amount of ${group} tuition and fees requested.`,
  ),
});

/** Records for stipend levels 0 to 7, which are items 03 to 10 of each postdoctoral group. */
const stipendLevelHelp = (
  item: string,
  plan: string,
  source: (level: number) => string,
): Record<string, Pinned> =>
  Object.fromEntries(
    Array.from({ length: 8 }, (_, level) => [
      `${item}-${String(level + 3).padStart(2, "0")}`,
      levelHelp(plan, source(level)),
    ]),
  );

/** Records for a group's stipends and tuition in the project totals. */
const cumulativeHelp = (
  item: string,
  amount: string,
): Record<string, Pinned> => ({
  [`${item}-1`]: groupHelp(
    "Cumulative dollar amount of stipends requested, for all budget periods (automatically calculated).",
    `Cumulative ${amount} stipends requested, for all budget periods (automatically calculated).`,
  ),
  [`${item}-2`]: groupHelp(
    "Cumulative dollar amount of tuition and fees requested, for all budget periods (automatically calculated).",
    `Cumulative ${amount} tuition and fees requested, for all budget periods (automatically calculated).`,
  ),
});

export const DIFF: FormDiff = {
  slug: "phs-398-training-budget",
  dat: {
    differingHelp: {
      ...traineeHelp("undergraduate", ["A-01-1", "A-01-2", "A-01-3", "A-01-4"]),
      "A-01-6": levelHelp(
        "Enter the number of stipends requested at this level.",
        "Enter the number of undergraduate stipends being requested at the first-year/sophomore level.",
      ),
      "A-01-7": levelHelp(
        "Enter the number of stipends requested at this level.",
        "Enter the number of undergraduate stipends being requested at the junior/senior level.",
      ),
      ...traineeHelp("predoctoral single degree", [
        "A-02-1",
        "A-02-2",
        "A-02-3",
        "A-02-4",
      ]),
      ...traineeHelp("predoctoral dual degree", [
        "A-03-1",
        "A-03-2",
        "A-03-3",
        "A-03-4",
      ]),
      ...traineeHelp("other", ["A-09-1", "A-09-2", "A-09-3", "A-09-4"]),
      ...traineeHelp("postdoctoral, non-degree seeking", [
        "A-06-01",
        "A-06-02",
        "A-06-11",
        "A-06-12",
      ]),
      ...stipendLevelHelp(
        "A-06",
        "Enter the number of stipends requested at this level.",
        (level) =>
          `Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level ${level}.`,
      ),
      ...traineeHelp("postdoctoral, degree seeking", [
        "A-07-01",
        "A-07-02",
        "A-07-11",
        "A-07-12",
      ]),
      ...stipendLevelHelp(
        "A-07",
        "Enter the number of stipends requested at this level.",
        (level) =>
          `Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level ${level}.`,
      ),
      ...stipendLevelHelp(
        "A-08",
        "Total number of stipends requested at this level (automatically calculated).",
        (level) =>
          `Total number of postdoctoral stipends being requested, at stipend level ${level} (automatically calculated).`,
      ),
      ...cumulativeHelp("H-CB-A-01", "dollar amount of undergraduate"),
      ...cumulativeHelp(
        "H-CB-A-02",
        "dollar amount of predoctoral single degree",
      ),
      ...cumulativeHelp(
        "H-CB-A-03",
        "dollar amount of predoctoral dual degree",
      ),
      ...cumulativeHelp("H-CB-A-04", "total dollar amount of predoctoral"),
      ...cumulativeHelp(
        "H-CB-A-05",
        "dollar amount of postdoctoral, non-degree seeking",
      ),
      ...cumulativeHelp(
        "H-CB-A-06",
        "dollar amount of postdoctoral, degree seeking",
      ),
      ...cumulativeHelp("H-CB-A-07", "total dollar amount of postdoctoral"),
      ...cumulativeHelp("H-CB-A-08", "dollar amount of other"),
      "C-0": budgetTotalHelp(
        "Total direct costs (automatically calculated).",
        "Total dollar amount of direct costs requested (automatically calculated).",
      ),
      "D-5": budgetTotalHelp(
        "Total indirect (F&A) costs (automatically calculated).",
        "Total dollar amount of indirect costs requested (automatically calculated).",
      ),
      "E-0": budgetTotalHelp(
        "Total direct and indirect (F&A) costs (automatically calculated).",
        "Total dollar amount of direct and indirect costs requested (automatically calculated).",
      ),
      "H-CB-C-0": budgetTotalHelp(
        "Total direct costs (automatically calculated).",
        "Cumulative dollar amount of total direct costs requested, for all budget periods (automatically calculated).",
      ),
      "H-CB-D-0": budgetTotalHelp(
        "Total indirect (F&A) costs (automatically calculated).",
        "Cumulative dollar amount of total indirect costs requested, for all budget periods (automatically calculated).",
      ),
      "H-CB-E-0": budgetTotalHelp(
        "Total direct and indirect (F&A) costs (automatically calculated).",
        "Cumulative dollar amount of total direct and indirect costs requested, for all budget periods (automatically calculated).",
      ),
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
