import "simpler-forms";
import "./form.tsp";

using SimplerForms;
namespace Forms.Phs398ModularBudget;

@UI.layout(Phs398ModularBudget)
model ModularBudgetLayout {
  @UI.field(Form.periods)
  periods: {
    startDate: BudgetPeriod.startDate;
    endDate: BudgetPeriod.endDate;

    @UI.label("A. Direct Costs")
    directCosts: {
      directCostsLessConsortiumFandA: BudgetPeriod.directCostsLessConsortiumFandA;
      consortiumFandA: BudgetPeriod.consortiumFandA;
      directTotal: BudgetPeriod.directTotal;
    };

    @UI.label("B. Indirect (F&A) Costs")
    indirect: {
      indirectCosts: BudgetPeriod.indirectCosts;
      cognizantAgency: BudgetPeriod.cognizantAgency;
      agreementDate: BudgetPeriod.agreementDate;
      indirectTotal: BudgetPeriod.indirectTotal;
    };

    @UI.label("C. Total Direct and Indirect (F&A) Costs (A + B)")
    totalCosts: {
      total: BudgetPeriod.total;
    };
  };

  @UI.label("Cumulative Budget Information")
  cumulative: {
    totals: Form.totals;
    justifications: Form.justifications;
  };

  /** Public reporting burden for this collection of information is estimated to average 1 hour per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information.  An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB control number.  Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden, to: NIH, Project Clearance Branch, 6705 Rockledge Drive, MSC 7974, Bethesda, MD 20892-7974, ATTN: PRA (0925-0001).  Do not return the completed form to this address. */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
