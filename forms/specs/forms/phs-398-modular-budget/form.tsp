import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;
namespace Forms.Phs398ModularBudget;

@Sgg.sync(#{
  instructions: "3196fd89-cb5c-487d-be5a-38e5b0f48948",
  xml: "mapping",
})
@Meta.form(#{
  id: "phs-398-modular-budget",
  formName: "PHS 398 Modular Budget",
})
@GrantsGov.form(#{
  legacyFormId: 403,
  shortFormName: "PHS398_ModularBudget_1_2",
  formVersion: "1.2",
  agencyCode: "SGG",
  ombNumber: "0925-0001",
  expirationDate: "2027-12-31",
})
@example(Examples.onePeriod, #{ title: "One period without indirect costs" })
@example(
  Examples.twoPeriods,
  #{ title: "Two periods with indirect costs and three justifications" }
)
model Phs398ModularBudget {
  @UI.label("Budget Period")
  @minItems(1)
  @maxItems(5)
  periods: BudgetPeriod[];

  @UI.label("1. Total Costs, Entire Project Period")
  totals?: CumulativeTotals;

  @UI.label("2. Budget Justifications")
  justifications?: Justifications;
}
