import "simpler-forms";

import "#questions/index.tsp";

using SimplerForms;

namespace Questions.Types;

// =============================================================================
// AMOUNTS
// =============================================================================

// `globLib:BudgetAmountDataType`: a decimal from 0 to 999999999999.99 with two decimal places.
// Store the amount as a string, as the API's budget forms do, so no amount is rounded.
/** Enter the amount in dollars, with cents if any. */
@Meta.question(#{ id: "types/budget-amount" })
@Meta.tag(Catalogue.Tag.money)
@UI.label("Amount")
@pattern("^\\d{1,12}([.]\\d{2})?$")
@maxLength(15)
scalar BudgetAmount extends DecimalString;

// `globLib:BudgetTotalAmountDataType`: a decimal from 0 to 9999999999999.99, one digit wider
// than `BudgetAmount`.
/** Enter the total in dollars, with cents if any. */
@Meta.question(#{ id: "types/budget-total-amount" })
@Meta.tag(Catalogue.Tag.money)
@UI.label("Total")
@pattern("^\\d{1,13}([.]\\d{2})?$")
@maxLength(16)
scalar BudgetTotalAmount extends DecimalString;

// =============================================================================
// INDIRECT COSTS
// =============================================================================

// Both PHS budgets require a description for each indirect cost entry.
/** Enter the type of indirect cost. */
@Meta.question(#{ id: "types/indirect-cost-type" })
@UI.label("Indirect (F&A) Type")
@minLength(1)
@maxLength(64)
@pattern("\\S")
scalar IndirectCostType extends string;

// Both PHS budgets allow percentages through 999.99.
@Meta.question(#{ id: "types/indirect-rate" })
@UI.label("Indirect (F&A) Rate (%)")
@pattern("^[0-9]{1,3}([.][0-9]{1,2})?$")
scalar IndirectRate extends string;

model IndirectCost {
  type: IndirectCostType;

  /** Enter the indirect cost rate, as a percentage. For example if the rate is 50 percent , enter the number 50 (not 0.5). */
  rate?: IndirectRate;

  /** Enter the dollar amount of the base, for this indirect cost type. */
  @UI.label("Indirect (F&A) Base")
  base?: BudgetAmount;

  /** Enter funds requested for this indirect cost type. */
  @UI.label("Funds Requested ($)")
  fundsRequested: BudgetAmount;
}

// =============================================================================
// BUDGET TOTALS
// =============================================================================

// Each form sets the formulas on the property that uses this model.

model BudgetTotals {
  /** Total direct costs (automatically calculated). */
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @UI.label("Total Direct Costs")
  direct?: BudgetTotalAmount;

  /** Total indirect (F&A) costs (automatically calculated). */
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @UI.label("Total Indirect (F&A) Costs")
  indirect?: BudgetTotalAmount;

  /** Total direct and indirect (F&A) costs (automatically calculated). */
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @UI.label("Total Direct and Indirect (F&A) Costs")
  total?: BudgetTotalAmount;
}
