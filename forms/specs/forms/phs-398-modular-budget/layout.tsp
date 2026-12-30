import "simpler-forms";
import "./form.tsp";

using SimplerForms;
using Questions.Types;
namespace Forms.Phs398ModularBudget;

@UI.layout(Phs398ModularBudget)
model ModularBudgetLayout {
  @UI.field(Form.periods)
  periods: {
    startDate: BudgetPeriod.startDate;
    endDate: BudgetPeriod.endDate;

    @UI.label("A. Direct Costs")
    directCosts: {
      directCostsLessConsortiumIndirect: BudgetPeriod.directCostsLessConsortiumIndirect;
      consortiumIndirect: BudgetPeriod.consortiumIndirect;

      /** Total direct costs for this budget period (auto-calculated). */
      @UI.label("Total Direct Costs")
      direct: BudgetPeriod.totals::type.direct;
    };

    @UI.label("B. Indirect (F&A) Costs")
    indirect: {
      @UI.field(BudgetPeriod.indirectCosts)
      indirectCosts: {
        /** Enter the type of base; e.g., Salary & Wages, Modified Total Direct Costs, Other (explain).  Also indicate if Off-site.  If more than one rate/base is involved, use separate lines for each.   If you do not have a current indirect (F&A) rate(s) approved by a Federal agency, indicate "None--will negotiate" and include information for a proposed rate.  Use the budget justification if additional space is needed. */
        type: IndirectCost.type;

        /** Enter the most recent Indirect (F&A) rate(s) established with a cognizant Federal office, or in the case of for-profit organizations, the rate(s) established with the appropriate agency. If you have a cognizant/ oversight agency and are selected for an award, you must submit your indirect rate proposal to that office for approval.  If you do not have a cognizant/oversight agency, contact the awarding agency. */
        rate: IndirectCost.rate;

        /** Enter the base amount for the indirect (F&A) type. */
        @UI.label("Indirect (F&A) Base ($)")
        base: IndirectCost.base;

        /** Enter funds requested for the indirect (F&A) type. */
        fundsRequested: IndirectCost.fundsRequested;
      };

      cognizantAgency: BudgetPeriod.cognizantAgency;
      agreementDate: BudgetPeriod.agreementDate;

      /** Total indirect (F&A) costs for this budget period  (auto-calculated). */
      @UI.label("Total Indirect (F&A) Costs")
      indirect: BudgetPeriod.totals::type.indirect;
    };

    @UI.label("C. Total Direct and Indirect (F&A) Costs (A + B)")
    totalCosts: {
      /** Total direct and indirect (F&A) costs requested for this budget period (auto-calculated). */
      @UI.label("Funds Requested ($)")
      total: BudgetPeriod.totals::type.total;
    };
  };

  @UI.label("Cumulative Budget Information")
  cumulative: {
    @UI.field(Form.totals)
    totals: {
      directCostsLessConsortiumIndirect: CumulativeTotals.directCostsLessConsortiumIndirect;
      consortiumIndirect: CumulativeTotals.consortiumIndirect;

      /** Auto-calculated. */
      @UI.label("Section A, Total Direct Costs for Entire Project Period $")
      direct: CumulativeTotals.direct;

      /** Auto-calculated. */
      @UI.label("Section B, Total Indirect (F&A) Costs for Entire Project Period $")
      indirect: CumulativeTotals.indirect;

      /** Auto-calculated. */
      @UI.label("Section C, Total Direct and Indirect (F&A) Costs (A+B) for Entire Project Period $")
      total: CumulativeTotals.total;
    };

    justifications: Form.justifications;
  };

  /** Public reporting burden for this collection of information is estimated to average 1 hour per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information.  An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB control number.  Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden, to: NIH, Project Clearance Branch, 6705 Rockledge Drive, MSC 7974, Bethesda, MD 20892-7974, ATTN: PRA (0925-0001).  Do not return the completed form to this address. */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
