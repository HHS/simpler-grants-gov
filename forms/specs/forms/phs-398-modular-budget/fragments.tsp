import "simpler-forms";

import "#forms/index.tsp";
import "#questions/types/attachment.tsp";
import "#questions/types/budget.tsp";

using SimplerForms;
using Questions.Types;
namespace Forms.Phs398ModularBudget;

alias Form = Phs398ModularBudget;

// =============================================================================
// BUDGET PERIOD
// =============================================================================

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
  directCostsLessConsortiumIndirect: ModularAmount = ModularAmount.zero;

  /** Enter actual consortium indirect (F&A) costs for this budget period.
   *
   * If this project does not involve a consortium costs, leave blank. */
  @UI.label("Consortium Indirect (F&A)")
  consortiumIndirect?: BudgetAmount;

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

  @Populate.value(
    BudgetTotals.direct,
    Sum<[
      BudgetPeriod.directCostsLessConsortiumIndirect,
      BudgetPeriod.consortiumIndirect
    ]>
  )
  @Populate.value(
    BudgetTotals.indirect,
    Sum<Each<BudgetPeriod.indirectCosts, IndirectCost.fundsRequested>>
  )
  @Populate.value(
    BudgetTotals.total,
    Sum<[
      Path<[BudgetPeriod.totals, BudgetTotals.direct]>,
      Path<[BudgetPeriod.totals, BudgetTotals.indirect]>
    ]>
  )
  totals?: BudgetTotals;
}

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

// =============================================================================
// PROJECT TOTALS
// =============================================================================

// SGG calculates these across all budget periods.

model CumulativeTotals {
  /** Auto-calculated. */
  @UI.label("Section A, Total Direct Cost less Consortium Indirect (F&A) for Entire Project Period $")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<Form.periods, BudgetPeriod.directCostsLessConsortiumIndirect>>
  )
  directCostsLessConsortiumIndirect?: BudgetTotalAmount;

  /** Auto-calculated. */
  @UI.label("Section A, Total Consortium Indirect (F&A) for Entire Project Period $")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<Each<Form.periods, BudgetPeriod.consortiumIndirect>>)
  consortiumIndirect?: BudgetTotalAmount;

  ...BudgetTotals;
}

// =============================================================================
// BUDGET JUSTIFICATIONS
// =============================================================================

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
