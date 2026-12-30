import "simpler-forms";

import "#forms/index.tsp";
import "#questions/types/attachment.tsp";
import "#questions/types/budget.tsp";

using SimplerForms;
using Questions.Types;
namespace Forms.Phs398ModularBudget;

alias Form = Phs398ModularBudget;

@Meta.tag(Catalogue.Tag.money)
enum ModularAmount {
  zero: "0.00",
  one: "25000.00",
  two: "50000.00",
  three: "75000.00",
  four: "100000.00",
  five: "125000.00",
  six: "150000.00",
  seven: "175000.00",
  eight: "200000.00",
  nine: "225000.00",
  ten: "250000.00",
}

model BudgetPeriod {
  /** Enter your requested start date for the budget period. */
  @UI.label("Start Date")
  startDate?: plainDate;

  /** Enter your requested end date for the budget period. */
  @UI.label("End Date")
  @Validation.notBefore(BudgetPeriod.startDate)
  endDate?: plainDate;

  /** Enter the amount of direct costs, less any consortium indirect (F&A) costs for this budget period. This figure must be in $25,000 increments and may not exceed $250,000. This field is required. */
  @UI.label("Direct Cost less Consortium Indirect (F&A)")
  @UI.widget(Rendering.Widget.Select)
  directCostsLessConsortiumFandA: ModularAmount = ModularAmount.zero;

  /** Enter actual consortium indirect (F&A) costs for this budget period.
   *
   * If this project does not involve a consortium costs, leave blank. */
  @UI.label("Consortium Indirect (F&A)")
  consortiumFandA?: BudgetAmount;

  /** Total direct costs for this budget period (auto-calculated). */
  @UI.label("Total Direct Costs")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      BudgetPeriod.directCostsLessConsortiumFandA,
      BudgetPeriod.consortiumFandA
    ]>
  )
  directTotal?: BudgetTotalAmount;

  @UI.label("Indirect Cost")
  @maxItems(4)
  indirectCosts?: IndirectCost[];

  /** Enter the agency name, Point of Contact (POC) name, and POC phone number for the cognizant Federal agency.  If no cognizant agency is known, enter "None". */
  @UI.label("Cognizant Agency (Agency Name, POC Name and Phone Number)")
  @maxLength(180)
  cognizantAgency?: string;

  /** If you have a negotiated rate agreement, enter the agreement date. */
  @UI.label("Indirect (F&A) Rate Agreement Date")
  agreementDate?: plainDate;

  /** Total indirect (F&A) costs for this budget period  (auto-calculated). */
  @UI.label("Total Indirect (F&A) Costs")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<BudgetPeriod.indirectCosts, IndirectCost.fundsRequested>>
  )
  indirectTotal?: BudgetTotalAmount;

  /** Total direct and indirect (F&A) costs requested for this budget period (auto-calculated). */
  @UI.label("Funds Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<[BudgetPeriod.directTotal, BudgetPeriod.indirectTotal]>)
  total?: BudgetTotalAmount;
}

model IndirectCost {
  /** Enter the type of base; e.g., Salary & Wages, Modified Total Direct Costs, Other (explain).  Also indicate if Off-site.  If more than one rate/base is involved, use separate lines for each.   If you do not have a current indirect (F&A) rate(s) approved by a Federal agency, indicate "None--will negotiate" and include information for a proposed rate.  Use the budget justification if additional space is needed. */
  type: IndirectCostType;

  /** Enter the most recent Indirect (F&A) rate(s) established with a cognizant Federal office, or in the case of for-profit organizations, the rate(s) established with the appropriate agency. If you have a cognizant/ oversight agency and are selected for an award, you must submit your indirect rate proposal to that office for approval.  If you do not have a cognizant/oversight agency, contact the awarding agency. */
  rate?: IndirectRate;

  /** Enter the base amount for the indirect (F&A) type. */
  @UI.label("Indirect (F&A) Base ($)")
  base?: BudgetAmount;

  /** Enter funds requested for the indirect (F&A) type. */
  @UI.label("Funds Requested ($)")
  fundsRequested: BudgetAmount;
}

model CumulativeTotals {
  /** Auto-calculated. */
  @UI.label("Section A, Total Direct Cost less Consortium Indirect (F&A) for Entire Project Period $")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<Form.periods, BudgetPeriod.directCostsLessConsortiumFandA>>
  )
  directCostsLessConsortiumFandA?: BudgetTotalAmount;

  /** Auto-calculated. */
  @UI.label("Section A, Total Consortium Indirect (F&A) for Entire Project Period $")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<Each<Form.periods, BudgetPeriod.consortiumFandA>>)
  consortiumFandA?: BudgetTotalAmount;

  /** Auto-calculated. */
  @UI.label("Section A, Total Direct Costs for Entire Project Period $")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<Each<Form.periods, BudgetPeriod.directTotal>>)
  direct?: BudgetTotalAmount;

  /** Auto-calculated. */
  @UI.label("Section B, Total Indirect (F&A) Costs for Entire Project Period $")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<Each<Form.periods, BudgetPeriod.indirectTotal>>)
  indirect?: BudgetTotalAmount;

  /** Auto-calculated. */
  @UI.label("Section C, Total Direct and Indirect (F&A) Costs (A+B) for Entire Project Period $")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<Each<Form.periods, BudgetPeriod.total>>)
  total?: BudgetTotalAmount;
}

model Justifications {
  /** Attach PDF formatted file. See funding opportunity announcement and agency-specific instructions for additional guidance. */
  @UI.label("Personnel Justification")
  personnel?: Attachment;

  /** Attach PDF formatted file. See funding opportunity announcement and agency-specific instructions for additional guidance. */
  @UI.label("Consortium Justification")
  consortium?: Attachment;

  /** Attach PDF formatted file. See funding opportunity announcement and agency-specific instructions for additional guidance. */
  @UI.label("Additional Narrative Justification")
  additionalNarrative?: Attachment;
}
