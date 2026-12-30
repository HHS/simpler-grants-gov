import "simpler-forms";
import "./form.tsp";

using SimplerForms;
namespace Forms.Phs398TrainingBudget;

@UI.layout(Phs398TrainingBudget)
model TrainingBudgetLayout {
  @UI.label("PHS 398 Training Budget")
  budget: {
    @UI.visible(When<Not<IsSubaward>>)
    uei: Phs398TrainingBudget.organization::type.uei;

    budgetType: Phs398TrainingBudget.budgetType;

    @UI.visible(When<IsSubaward>)
    subawardUei: Phs398TrainingBudget.organization::type.subawardUei;

    @UI.field(Phs398TrainingBudget.organization) @UI.flatten organization: {
      @UI.visible(When<And<[IsProject, HasCopiedName]>>)
      @UI.label("")
      cover: {
        coverName: Organization.coverName;
      };

      @UI.visible(When<And<[IsProject, Not<HasCopiedName>]>>)
      name: Organization.name;

      @UI.visible(When<IsSubaward>)
      subawardName: Organization.subawardName;
    };
  };

  @UI.field(Phs398TrainingBudget.periods)
  periods: {
    startDate: Period.startDate;
    endDate: Period.endDate;

    @UI.label("A. Stipends, Tuition/Fees")
    stipendsAndFees: {
      undergraduate: Period.undergraduate;
      predocSingleDegree: Period.predocSingleDegree;
      predocDualDegree: Period.predocDualDegree;
      predocTotal: Period.predocTotal;

      @UI.field(Period.postdocNonDegree)
      postdocNonDegree: {
        fullTime: PostdocTrainees.fullTime;
        shortTerm: PostdocTrainees.shortTerm;

        /** Enter the number of postdoctoral, non-degree seeking stipends requested at each level. */
        stipendCounts: PostdocTrainees.stipendCounts;

        stipends: PostdocTrainees.stipends;
        tuitionAndFees: PostdocTrainees.tuitionAndFees;
      };

      @UI.field(Period.postdocDegree)
      postdocDegree: {
        fullTime: PostdocTrainees.fullTime;
        shortTerm: PostdocTrainees.shortTerm;

        /** Enter the number of postdoctoral, degree seeking stipends requested at each level. */
        stipendCounts: PostdocTrainees.stipendCounts;

        stipends: PostdocTrainees.stipends;
        tuitionAndFees: PostdocTrainees.tuitionAndFees;
      };

      postdocTotal: Period.postdocTotal;
      other: Period.other;
      stipends: Period.stipends;
      tuitionAndFees: Period.tuitionAndFees;
      stipendsAndTuition: Period.stipendsAndTuition;
    };

    otherDirectCosts: Period.otherDirectCosts;

    @UI.label("C. Total Direct Costs Requested (A + B)")
    direct: Period.totals::type.direct;

    @UI.label("D. Indirect (F&A) Costs")
    indirectCosts: {
      indirectCost1: Period.indirectCost1;
      indirectCost2: Period.indirectCost2;

      @UI.label("Total Indirect (F&A) Costs Requested")
      indirect: Period.totals::type.indirect;
    };

    @UI.label("E. Total Direct and Indirect (F&A) Costs Requested (C + D)")
    total: Period.totals::type.total;
  };

  @UI.label("F. Budget Justification")
  justification: {
    justification: Phs398TrainingBudget.justification;
  };

  @UI.label("PHS 398 Training Budget, Cumulative Budget")
  @UI.field(Phs398TrainingBudget.totals)
  totals: {
    @UI.label("A. Stipends, Tuition/Fees")
    stipendsAndFees: {
      undergraduate: Totals.undergraduate;
      predocSingleDegree: Totals.predocSingleDegree;
      predocDualDegree: Totals.predocDualDegree;
      predocTotal: Totals.predocTotal;
      postdocNonDegree: Totals.postdocNonDegree;
      postdocDegree: Totals.postdocDegree;
      postdocTotal: Totals.postdocTotal;
      other: Totals.other;
      stipends: Totals.stipends;
      tuitionAndFees: Totals.tuitionAndFees;
      stipendsAndTuition: Totals.stipendsAndTuition;
    };

    @UI.field(Totals.otherDirectCosts)
    otherDirectCosts: {
      /** Cumulative dollar amount of trainee travel requested, for all budget periods (automatically calculated). */
      traineeTravel: OtherDirectCostTotals.traineeTravel;

      /** Cumulative dollar amount of training related expenses requested, for all budget periods (automatically calculated). */
      trainingRelatedExpenses: OtherDirectCostTotals.trainingRelatedExpenses;

      /** Cumulative dollar amount of total direct costs from R&R budget form, for all budget periods (automatically calculated). */
      researchDirectCosts: OtherDirectCostTotals.researchDirectCosts;

      /** Cumulative dollar amount of consortium training costs, for all budget periods (automatically calculated). */
      consortiumTrainingCosts: OtherDirectCostTotals.consortiumTrainingCosts;

      /** Cumulative dollar amount of other direct costs requested, for all budget periods (automatically calculated). */
      total: OtherDirectCostTotals.total;
    };

    @UI.label("C. Total Direct Costs Requested (A + B)")
    direct: Totals.direct;

    @UI.label("D. Total Indirect (F&A) Costs Requested")
    indirect: Totals.indirect;

    @UI.label("E. Total Direct and Indirect (F&A) Costs Requested (C + D)")
    total: Totals.total;
  };

  /** Public reporting burden for this collection of information is estimated to average 2 hours per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information.  An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB control number.  Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden, to: NIH, Project Clearance Branch, 6705 Rockledge Drive, MSC 7974, Bethesda, MD 20892-7974, ATTN: PRA (0925-0001).  Do not return the completed form to this address. */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
