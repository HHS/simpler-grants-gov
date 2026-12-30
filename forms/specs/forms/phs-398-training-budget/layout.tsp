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

      @UI.field(Period.predocSingleDegree)
      predocSingleDegree: {
        /** Enter number of predoctoral single degree, full time trainees. */
        fullTime: TraineeGroup.fullTime;

        /** Enter number of predoctoral single degree, short term trainees. */
        shortTerm: TraineeGroup.shortTerm;

        /** Enter the dollar amount of predoctoral single degree stipends requested. */
        stipends: TraineeGroup.stipends;

        /** Enter the dollar amount of predoctoral single degree tuition and fees requested. */
        tuitionAndFees: TraineeGroup.tuitionAndFees;
      };

      @UI.field(Period.predocDualDegree)
      predocDualDegree: {
        /** Enter number of predoctoral dual degree, full time trainees. */
        fullTime: TraineeGroup.fullTime;

        /** Enter number of predoctoral dual degree, short term trainees. */
        shortTerm: TraineeGroup.shortTerm;

        /** Enter the dollar amount of predoctoral dual degree stipends requested. */
        stipends: TraineeGroup.stipends;

        /** Enter the dollar amount of predoctoral dual degree tuition and fees requested. */
        tuitionAndFees: TraineeGroup.tuitionAndFees;
      };

      predocTotal: Period.predocTotal;

      @UI.field(Period.postdocNonDegree)
      postdocNonDegree: {
        /** Enter number of postdoctoral, non-degree seeking, full time trainees. */
        fullTime: PostdocTrainees.fullTime;

        /** Enter number of postdoctoral, non-degree seeking, short term trainees. */
        shortTerm: PostdocTrainees.shortTerm;

        @UI.field(PostdocTrainees.stipendLevels)
        stipendLevels: {
          /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 0. */
          level0: StipendLevels.level0;

          /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 1. */
          level1: StipendLevels.level1;

          /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 2. */
          level2: StipendLevels.level2;

          /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 3. */
          level3: StipendLevels.level3;

          /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 4. */
          level4: StipendLevels.level4;

          /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 5. */
          level5: StipendLevels.level5;

          /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 6. */
          level6: StipendLevels.level6;

          /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 7. */
          level7: StipendLevels.level7;
        };

        /** Enter the dollar amount of postdoctoral, non-degree seeking stipends requested. */
        stipends: PostdocTrainees.stipends;

        /** Enter the dollar amount of postdoctoral, non-degree seeking tuition and fees requested. */
        tuitionAndFees: PostdocTrainees.tuitionAndFees;
      };

      @UI.field(Period.postdocDegree)
      postdocDegree: {
        /** Enter number of postdoctoral, degree seeking, full time trainees. */
        fullTime: PostdocTrainees.fullTime;

        /** Enter number of postdoctoral, degree seeking, short term trainees. */
        shortTerm: PostdocTrainees.shortTerm;

        @UI.field(PostdocTrainees.stipendLevels)
        stipendLevels: {
          /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 0. */
          level0: StipendLevels.level0;

          /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 1. */
          level1: StipendLevels.level1;

          /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 2. */
          level2: StipendLevels.level2;

          /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 3. */
          level3: StipendLevels.level3;

          /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 4. */
          level4: StipendLevels.level4;

          /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 5. */
          level5: StipendLevels.level5;

          /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 6. */
          level6: StipendLevels.level6;

          /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 7. */
          level7: StipendLevels.level7;
        };

        /** Enter the dollar amount of postdoctoral, degree seeking stipends requested. */
        stipends: PostdocTrainees.stipends;

        /** Enter the dollar amount of postdoctoral, degree seeking tuition and fees requested. */
        tuitionAndFees: PostdocTrainees.tuitionAndFees;
      };

      @UI.field(Period.postdocTotal)
      postdocTotal: {
        fullTime: PostdocTotal.fullTime;
        shortTerm: PostdocTotal.shortTerm;

        @UI.field(PostdocTotal.stipendLevels)
        stipendLevels: {
          /** Total number of postdoctoral stipends being requested, at stipend level 0 (automatically calculated). */
          level0: StipendLevelTotals.level0;

          /** Total number of postdoctoral stipends being requested, at stipend level 1 (automatically calculated). */
          level1: StipendLevelTotals.level1;

          /** Total number of postdoctoral stipends being requested, at stipend level 2 (automatically calculated). */
          level2: StipendLevelTotals.level2;

          /** Total number of postdoctoral stipends being requested, at stipend level 3 (automatically calculated). */
          level3: StipendLevelTotals.level3;

          /** Total number of postdoctoral stipends being requested, at stipend level 4 (automatically calculated). */
          level4: StipendLevelTotals.level4;

          /** Total number of postdoctoral stipends being requested, at stipend level 5 (automatically calculated). */
          level5: StipendLevelTotals.level5;

          /** Total number of postdoctoral stipends being requested, at stipend level 6 (automatically calculated). */
          level6: StipendLevelTotals.level6;

          /** Total number of postdoctoral stipends being requested, at stipend level 7 (automatically calculated). */
          level7: StipendLevelTotals.level7;
        };

        stipends: PostdocTotal.stipends;
        tuitionAndFees: PostdocTotal.tuitionAndFees;
      };

      @UI.field(Period.other)
      other: {
        /** Enter number of other, full time trainees. */
        fullTime: TraineeGroup.fullTime;

        /** Enter number of other, short term trainees. */
        shortTerm: TraineeGroup.shortTerm;

        /** Enter the dollar amount of other stipends requested. */
        stipends: TraineeGroup.stipends;

        /** Enter the dollar amount of other tuition and fees requested. */
        tuitionAndFees: TraineeGroup.tuitionAndFees;
      };

      stipends: Period.stipends;
      tuitionAndFees: Period.tuitionAndFees;
      stipendsAndTuition: Period.stipendsAndTuition;
    };

    otherDirectCosts: Period.otherDirectCosts;

    /** Total dollar amount of direct costs requested (automatically calculated). */
    @UI.label("C. Total Direct Costs Requested (A + B)")
    direct: Period.totals::type.direct;

    @UI.label("D. Indirect (F&A) Costs")
    indirectCosts: {
      indirectCost1: Period.indirectCost1;
      indirectCost2: Period.indirectCost2;

      /** Total dollar amount of indirect costs requested (automatically calculated). */
      @UI.label("Total Indirect (F&A) Costs Requested")
      indirect: Period.totals::type.indirect;
    };

    /** Total dollar amount of direct and indirect costs requested (automatically calculated). */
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
      @UI.field(Totals.undergraduate)
      undergraduate: {
        /** Cumulative dollar amount of undergraduate stipends requested, for all budget periods (automatically calculated). */
        stipends: TraineeCosts.stipends;

        /** Cumulative dollar amount of undergraduate tuition and fees requested, for all budget periods (automatically calculated). */
        tuitionAndFees: TraineeCosts.tuitionAndFees;
      };

      @UI.field(Totals.predocSingleDegree)
      predocSingleDegree: {
        /** Cumulative dollar amount of predoctoral single degree stipends requested, for all budget periods (automatically calculated). */
        stipends: TraineeCosts.stipends;

        /** Cumulative dollar amount of predoctoral single degree tuition and fees requested, for all budget periods (automatically calculated). */
        tuitionAndFees: TraineeCosts.tuitionAndFees;
      };

      @UI.field(Totals.predocDualDegree)
      predocDualDegree: {
        /** Cumulative dollar amount of predoctoral dual degree stipends requested, for all budget periods (automatically calculated). */
        stipends: TraineeCosts.stipends;

        /** Cumulative dollar amount of predoctoral dual degree tuition and fees requested, for all budget periods (automatically calculated). */
        tuitionAndFees: TraineeCosts.tuitionAndFees;
      };

      @UI.field(Totals.predocTotal)
      predocTotal: {
        /** Cumulative total dollar amount of predoctoral stipends requested, for all budget periods (automatically calculated). */
        stipends: TraineeCosts.stipends;

        /** Cumulative total dollar amount of predoctoral tuition and fees requested, for all budget periods (automatically calculated). */
        tuitionAndFees: TraineeCosts.tuitionAndFees;
      };

      @UI.field(Totals.postdocNonDegree)
      postdocNonDegree: {
        /** Cumulative dollar amount of postdoctoral, non-degree seeking stipends requested, for all budget periods (automatically calculated). */
        stipends: TraineeCosts.stipends;

        /** Cumulative dollar amount of postdoctoral, non-degree seeking tuition and fees requested, for all budget periods (automatically calculated). */
        tuitionAndFees: TraineeCosts.tuitionAndFees;
      };

      @UI.field(Totals.postdocDegree)
      postdocDegree: {
        /** Cumulative dollar amount of postdoctoral, degree seeking stipends requested, for all budget periods (automatically calculated). */
        stipends: TraineeCosts.stipends;

        /** Cumulative dollar amount of postdoctoral, degree seeking tuition and fees requested, for all budget periods (automatically calculated). */
        tuitionAndFees: TraineeCosts.tuitionAndFees;
      };

      @UI.field(Totals.postdocTotal)
      postdocTotal: {
        /** Cumulative total dollar amount of postdoctoral stipends requested, for all budget periods (automatically calculated). */
        stipends: TraineeCosts.stipends;

        /** Cumulative total dollar amount of postdoctoral tuition and fees requested, for all budget periods (automatically calculated). */
        tuitionAndFees: TraineeCosts.tuitionAndFees;
      };

      @UI.field(Totals.other)
      other: {
        /** Cumulative dollar amount of other stipends requested, for all budget periods (automatically calculated). */
        stipends: TraineeCosts.stipends;

        /** Cumulative dollar amount of other tuition and fees requested, for all budget periods (automatically calculated). */
        tuitionAndFees: TraineeCosts.tuitionAndFees;
      };

      stipends: Totals.stipends;
      tuitionAndFees: Totals.tuitionAndFees;
      stipendsAndTuition: Totals.stipendsAndTuition;
    };

    @UI.field(Totals.otherDirectCosts)
    otherDirectCosts: {
      /** Cumulative dollar amount of trainee travel requested, for all budget periods (automatically calculated). */
      traineeTravel: OtherDirectCosts.traineeTravel;

      /** Cumulative dollar amount of training related expenses requested, for all budget periods (automatically calculated). */
      trainingRelatedExpenses: OtherDirectCosts.trainingRelatedExpenses;

      /** Cumulative dollar amount of total direct costs from R&R budget form, for all budget periods (automatically calculated). */
      researchDirectCosts: OtherDirectCosts.researchDirectCosts;

      /** Cumulative dollar amount of consortium training costs, for all budget periods (automatically calculated). */
      consortiumTrainingCosts: OtherDirectCosts.consortiumTrainingCosts;

      /** Cumulative dollar amount of other direct costs requested, for all budget periods (automatically calculated). */
      total: OtherDirectCosts.total;
    };

    /** Cumulative dollar amount of total direct costs requested, for all budget periods (automatically calculated). */
    @UI.label("C. Total Direct Costs Requested (A + B)")
    direct: Totals.direct;

    /** Cumulative dollar amount of total indirect costs requested, for all budget periods (automatically calculated). */
    @UI.label("D. Total Indirect (F&A) Costs Requested")
    indirect: Totals.indirect;

    /** Cumulative dollar amount of total direct and indirect costs requested, for all budget periods (automatically calculated). */
    @UI.label("E. Total Direct and Indirect (F&A) Costs Requested (C + D)")
    total: Totals.total;
  };

  /** Public reporting burden for this collection of information is estimated to average 2 hours per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information.  An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB control number.  Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden, to: NIH, Project Clearance Branch, 6705 Rockledge Drive, MSC 7974, Bethesda, MD 20892-7974, ATTN: PRA (0925-0001).  Do not return the completed form to this address. */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
