import "simpler-forms";
import "#questions/types/budget.tsp";

using SimplerForms;
using Questions.Types;
namespace Forms.Phs398TrainingBudget;

alias Form = Phs398TrainingBudget;

@minValue(0)
@maxValue(999)
scalar TraineeCount extends int32;

@minValue(0)
@maxValue(9999)
scalar TraineeTotal extends int32;

model Period {
  /** Enter the budget period start date in the format MM/DD/YYYY. */
  @UI.label("Start Date")
  startDate: plainDate;

  /** Enter the budget period end date in the format MM/DD/YYYY. */
  @UI.label("End Date")
  @Validation.notBefore(Period.startDate)
  endDate: plainDate;

  @UI.label("Undergraduate")
  undergraduate?: Undergraduate;

  @UI.label("Predoctoral: Single Degree")
  predocSingleDegree?: PredocSingleDegree;

  @UI.label("Dual Degree")
  predocDualDegree?: PredocDualDegree;

  @UI.label("Total Predoctoral")
  predocTotal?: PredocTotal;

  @UI.label("Postdoctoral: Non-degree Seeking")
  postdocNonDegree?: PostdocNonDegree;

  @UI.label("Degree Seeking")
  postdocDegree?: PostdocDegree;

  @UI.label("Total Postdoctoral")
  postdocTotal?: PostdocTotal;

  @UI.label("Other")
  other?: OtherTrainees;

  /** Total dollar amount of stipends requested (automatically calculated). */
  @UI.label("Total Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.undergraduate, Undergraduate.stipends]>,
      Path<[Period.predocTotal, PredocTotal.stipends]>,
      Path<[Period.postdocTotal, PostdocTotal.stipends]>,
      Path<[Period.other, OtherTrainees.stipends]>
    ]>
  )
  stipends?: BudgetTotalAmount;

  /** Total dollar amount of tuition and fees requested (automatically calculated). */
  @UI.label("Total Tuition and Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.undergraduate, Undergraduate.tuitionAndFees]>,
      Path<[Period.predocTotal, PredocTotal.tuitionAndFees]>,
      Path<[Period.postdocTotal, PostdocTotal.tuitionAndFees]>,
      Path<[Period.other, OtherTrainees.tuitionAndFees]>
    ]>
  )
  tuitionAndFees?: BudgetTotalAmount;

  /** Total dollar amount of stipends plus tuition and fees requested (automatically calculated). */
  @UI.label("Total Stipends + Tuition/Fees Requested")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<[Period.stipends, Period.tuitionAndFees]>)
  stipendsAndTuition?: BudgetTotalAmount;

  @UI.label("B. Other Direct Costs")
  otherDirectCosts?: OtherDirectCosts;

  /** Total dollar amount of direct costs requested (automatically calculated). */
  @UI.label("C. Total Direct Costs Requested (A + B)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Period.stipendsAndTuition,
      Path<[Period.otherDirectCosts, OtherDirectCosts.total]>
    ]>
  )
  directTotal?: BudgetTotalAmount;

  @UI.label("Indirect (F&A) Cost 1")
  indirectCost1?: TrainingIndirectCost;

  @UI.label("Indirect (F&A) Cost 2")
  indirectCost2?: TrainingIndirectCost;

  /** Total dollar amount of indirect costs requested (automatically calculated). */
  @UI.label("Total Indirect (F&A) Costs Requested")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.indirectCost1, TrainingIndirectCost.fundsRequested]>,
      Path<[Period.indirectCost2, TrainingIndirectCost.fundsRequested]>
    ]>
  )
  indirectTotal?: BudgetTotalAmount;

  /** Total dollar amount of direct and indirect costs requested (automatically calculated). */
  @UI.label("E. Total Direct and Indirect (F&A) Costs Requested (C + D)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<[Period.directTotal, Period.indirectTotal]>)
  total?: BudgetTotalAmount;
}

model Totals {
  @UI.label("Undergraduate")
  undergraduate?: CumulativeUndergraduate;

  @UI.label("Predoctoral: Single Degree")
  predocSingleDegree?: CumulativePredocSingleDegree;

  @UI.label("Dual Degree")
  predocDualDegree?: CumulativePredocDualDegree;

  @UI.label("Total Predoctoral")
  predocTotal?: CumulativePredocTotal;

  @UI.label("Postdoctoral: Non-degree Seeking")
  postdocNonDegree?: CumulativePostdocNonDegree;

  @UI.label("Degree Seeking")
  postdocDegree?: CumulativePostdocDegree;

  @UI.label("Total Postdoctoral")
  postdocTotal?: CumulativePostdocTotal;

  @UI.label("Other")
  other?: CumulativeOther;

  /** Cumulative dollar amount of stipends requested, for all budget periods (automatically calculated). */
  @UI.label("Total Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<Each<Form.periods, Period.stipends>>)
  stipends?: BudgetTotalAmount;

  /** Cumulative dollar amount of tuition and fees requested, for all budget periods (automatically calculated). */
  @UI.label("Total Tuition and Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<Each<Form.periods, Period.tuitionAndFees>>)
  tuitionAndFees?: BudgetTotalAmount;

  /** Cumulative dollar amount of stipends plus tuition and fees requested, for all budget periods (automatically calculated). */
  @UI.label("Total Stipends + Tuition/Fees Requested")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<Each<Form.periods, Period.stipendsAndTuition>>)
  stipendsAndTuition?: BudgetTotalAmount;

  @UI.label("B. Other Direct Costs")
  otherDirectCosts?: CumulativeOtherDirectCosts;

  /** Cumulative dollar amount of total direct costs requested, for all budget periods (automatically calculated). */
  @UI.label("C. Total Direct Costs Requested (A + B)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<Each<Form.periods, Period.directTotal>>)
  direct?: BudgetTotalAmount;

  /** Cumulative dollar amount of total indirect costs requested, for all budget periods (automatically calculated). */
  @UI.label("D. Total Indirect (F&A) Costs Requested")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<Each<Form.periods, Period.indirectTotal>>)
  indirect?: BudgetTotalAmount;

  /** Cumulative dollar amount of total direct and indirect costs requested, for all budget periods (automatically calculated). */
  @UI.label("E. Total Direct and Indirect (F&A) Costs Requested (C + D)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(Sum<Each<Form.periods, Period.total>>)
  total?: BudgetTotalAmount;
}

model Undergraduate {
  /** Enter number of undergraduate, full time trainees. */
  @UI.label("Full Time")
  fullTime?: TraineeCount;

  /** Enter number of undergraduate, short term trainees. */
  @UI.label("Short Term")
  shortTerm?: TraineeCount;

  /** Enter the dollar amount of undergraduate stipends requested. */
  @UI.label("Stipends Requested ($)")
  stipends?: BudgetAmount;

  /** Enter the dollar amount of undergraduate tuition and fees requested. */
  @UI.label("Tuition/Fees Requested ($)")
  tuitionAndFees?: BudgetAmount;

  /** Enter the number of undergraduate stipends being requested at the first-year/sophomore level. */
  @UI.label("First-Year/Soph.")
  firstYearSophomore?: TraineeCount;

  /** Enter the number of undergraduate stipends being requested at the junior/senior level. */
  @UI.label("Junior/Senior")
  juniorSenior?: TraineeCount;
}

model CumulativeUndergraduate {
  /** Cumulative dollar amount of undergraduate stipends requested, for all budget periods (automatically calculated). */
  @UI.label("Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.undergraduate, Undergraduate.stipends]>
    >>
  )
  stipends?: BudgetTotalAmount;

  /** Cumulative dollar amount of undergraduate tuition and fees requested, for all budget periods (automatically calculated). */
  @UI.label("Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.undergraduate, Undergraduate.tuitionAndFees]>
    >>
  )
  tuitionAndFees?: BudgetTotalAmount;
}

model PredocSingleDegree {
  /** Enter number of predoctoral single degree, full time trainees. */
  @UI.label("Full Time")
  fullTime?: TraineeCount;

  /** Enter number of predoctoral single degree, short term trainees. */
  @UI.label("Short Term")
  shortTerm?: TraineeCount;

  /** Enter the dollar amount of predoctoral single degree stipends requested. */
  @UI.label("Stipends Requested ($)")
  stipends?: BudgetAmount;

  /** Enter the dollar amount of predoctoral single degree tuition and fees requested. */
  @UI.label("Tuition/Fees Requested ($)")
  tuitionAndFees?: BudgetAmount;
}

model CumulativePredocSingleDegree {
  /** Cumulative dollar amount of predoctoral single degree stipends requested, for all budget periods (automatically calculated). */
  @UI.label("Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.predocSingleDegree, PredocSingleDegree.stipends]>
    >>
  )
  stipends?: BudgetTotalAmount;

  /** Cumulative dollar amount of predoctoral single degree tuition and fees requested, for all budget periods (automatically calculated). */
  @UI.label("Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.predocSingleDegree, PredocSingleDegree.tuitionAndFees]>
    >>
  )
  tuitionAndFees?: BudgetTotalAmount;
}

model PredocDualDegree {
  /** Enter number of predoctoral dual degree, full time trainees. */
  @UI.label("Full Time")
  fullTime?: TraineeCount;

  /** Enter number of predoctoral dual degree, short term trainees. */
  @UI.label("Short Term")
  shortTerm?: TraineeCount;

  /** Enter the dollar amount of predoctoral dual degree stipends requested. */
  @UI.label("Stipends Requested ($)")
  stipends?: BudgetAmount;

  /** Enter the dollar amount of predoctoral dual degree tuition and fees requested. */
  @UI.label("Tuition/Fees Requested ($)")
  tuitionAndFees?: BudgetAmount;
}

model CumulativePredocDualDegree {
  /** Cumulative dollar amount of predoctoral dual degree stipends requested, for all budget periods (automatically calculated). */
  @UI.label("Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.predocDualDegree, PredocDualDegree.stipends]>
    >>
  )
  stipends?: BudgetTotalAmount;

  /** Cumulative dollar amount of predoctoral dual degree tuition and fees requested, for all budget periods (automatically calculated). */
  @UI.label("Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.predocDualDegree, PredocDualDegree.tuitionAndFees]>
    >>
  )
  tuitionAndFees?: BudgetTotalAmount;
}

model PredocTotal {
  /** Total number of predoctoral full time trainees (automatically calculated). */
  @UI.label("Full Time")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.predocSingleDegree, PredocSingleDegree.fullTime]>,
      Path<[Period.predocDualDegree, PredocDualDegree.fullTime]>
    ]>
  )
  fullTime?: TraineeTotal;

  /** Total number of predoctoral short term trainees (automatically calculated). */
  @UI.label("Short Term")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.predocSingleDegree, PredocSingleDegree.shortTerm]>,
      Path<[Period.predocDualDegree, PredocDualDegree.shortTerm]>
    ]>
  )
  shortTerm?: TraineeTotal;

  /** Total dollar amount of predoctoral stipends requested (automatically calculated). */
  @UI.label("Total Predoctoral Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.predocSingleDegree, PredocSingleDegree.stipends]>,
      Path<[Period.predocDualDegree, PredocDualDegree.stipends]>
    ]>
  )
  stipends?: BudgetTotalAmount;

  /** Total dollar amount of predoctoral tuition and fees requested (automatically calculated). */
  @UI.label("Total Predoctoral Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.predocSingleDegree, PredocSingleDegree.tuitionAndFees]>,
      Path<[Period.predocDualDegree, PredocDualDegree.tuitionAndFees]>
    ]>
  )
  tuitionAndFees?: BudgetTotalAmount;
}

model CumulativePredocTotal {
  /** Cumulative total dollar amount of predoctoral stipends requested, for all budget periods (automatically calculated). */
  @UI.label("Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<Form.periods, Path<[Period.predocTotal, PredocTotal.stipends]>>>
  )
  stipends?: BudgetTotalAmount;

  /** Cumulative total dollar amount of predoctoral tuition and fees requested, for all budget periods (automatically calculated). */
  @UI.label("Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.predocTotal, PredocTotal.tuitionAndFees]>
    >>
  )
  tuitionAndFees?: BudgetTotalAmount;
}

model PostdocNonDegree {
  /** Enter number of postdoctoral, non-degree seeking, full time trainees. */
  @UI.label("Full Time")
  fullTime?: TraineeCount;

  /** Enter number of postdoctoral, non-degree seeking, short term trainees. */
  @UI.label("Short Term")
  shortTerm?: TraineeCount;

  /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 0. */
  @UI.label("Stipend Level 0")
  stipendLevel0?: TraineeCount;

  /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 1. */
  @UI.label("Stipend Level 1")
  stipendLevel1?: TraineeCount;

  /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 2. */
  @UI.label("Stipend Level 2")
  stipendLevel2?: TraineeCount;

  /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 3. */
  @UI.label("Stipend Level 3")
  stipendLevel3?: TraineeCount;

  /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 4. */
  @UI.label("Stipend Level 4")
  stipendLevel4?: TraineeCount;

  /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 5. */
  @UI.label("Stipend Level 5")
  stipendLevel5?: TraineeCount;

  /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 6. */
  @UI.label("Stipend Level 6")
  stipendLevel6?: TraineeCount;

  /** Enter the number of postdoctoral, non-degree seeking stipends being requested, at stipend level 7. */
  @UI.label("Stipend Level 7")
  stipendLevel7?: TraineeCount;

  /** Enter the dollar amount of postdoctoral, non-degree seeking stipends requested. */
  @UI.label("Stipends Requested ($)")
  stipends?: BudgetAmount;

  /** Enter the dollar amount of postdoctoral, non-degree seeking tuition and fees requested. */
  @UI.label("Tuition/Fees Requested ($)")
  tuitionAndFees?: BudgetAmount;
}

model CumulativePostdocNonDegree {
  /** Cumulative dollar amount of postdoctoral, non-degree seeking stipends requested, for all budget periods (automatically calculated). */
  @UI.label("Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.postdocNonDegree, PostdocNonDegree.stipends]>
    >>
  )
  stipends?: BudgetTotalAmount;

  /** Cumulative dollar amount of postdoctoral, non-degree seeking tuition and fees requested, for all budget periods (automatically calculated). */
  @UI.label("Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.postdocNonDegree, PostdocNonDegree.tuitionAndFees]>
    >>
  )
  tuitionAndFees?: BudgetTotalAmount;
}

model PostdocDegree {
  /** Enter number of postdoctoral, degree seeking, full time trainees. */
  @UI.label("Full Time")
  fullTime?: TraineeCount;

  /** Enter number of postdoctoral, degree seeking, short term trainees. */
  @UI.label("Short Term")
  shortTerm?: TraineeCount;

  /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 0. */
  @UI.label("Stipend Level 0")
  stipendLevel0?: TraineeCount;

  /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 1. */
  @UI.label("Stipend Level 1")
  stipendLevel1?: TraineeCount;

  /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 2. */
  @UI.label("Stipend Level 2")
  stipendLevel2?: TraineeCount;

  /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 3. */
  @UI.label("Stipend Level 3")
  stipendLevel3?: TraineeCount;

  /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 4. */
  @UI.label("Stipend Level 4")
  stipendLevel4?: TraineeCount;

  /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 5. */
  @UI.label("Stipend Level 5")
  stipendLevel5?: TraineeCount;

  /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 6. */
  @UI.label("Stipend Level 6")
  stipendLevel6?: TraineeCount;

  /** Enter the number of postdoctoral, degree seeking stipends being requested, at stipend level 7. */
  @UI.label("Stipend Level 7")
  stipendLevel7?: TraineeCount;

  /** Enter the dollar amount of postdoctoral, degree seeking stipends requested. */
  @UI.label("Stipends Requested ($)")
  stipends?: BudgetAmount;

  /** Enter the dollar amount of postdoctoral, degree seeking tuition and fees requested. */
  @UI.label("Tuition/Fees Requested ($)")
  tuitionAndFees?: BudgetAmount;
}

model CumulativePostdocDegree {
  /** Cumulative dollar amount of postdoctoral, degree seeking stipends requested, for all budget periods (automatically calculated). */
  @UI.label("Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.postdocDegree, PostdocDegree.stipends]>
    >>
  )
  stipends?: BudgetTotalAmount;

  /** Cumulative dollar amount of postdoctoral, degree seeking tuition and fees requested, for all budget periods (automatically calculated). */
  @UI.label("Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.postdocDegree, PostdocDegree.tuitionAndFees]>
    >>
  )
  tuitionAndFees?: BudgetTotalAmount;
}

model PostdocTotal {
  /** Total number of postdoctoral full time trainees (automatically calculated). */
  @UI.label("Full Time")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.fullTime]>,
      Path<[Period.postdocDegree, PostdocDegree.fullTime]>
    ]>
  )
  fullTime?: TraineeTotal;

  /** Total number of postdoctoral short term trainees (automatically calculated). */
  @UI.label("Short Term")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.shortTerm]>,
      Path<[Period.postdocDegree, PostdocDegree.shortTerm]>
    ]>
  )
  shortTerm?: TraineeTotal;

  /** Total number of postdoctoral stipends being requested, at stipend level 0 (automatically calculated). */
  @UI.label("Stipend Level 0")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.stipendLevel0]>,
      Path<[Period.postdocDegree, PostdocDegree.stipendLevel0]>
    ]>
  )
  stipendLevel0?: TraineeTotal;

  /** Total number of postdoctoral stipends being requested, at stipend level 1 (automatically calculated). */
  @UI.label("Stipend Level 1")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.stipendLevel1]>,
      Path<[Period.postdocDegree, PostdocDegree.stipendLevel1]>
    ]>
  )
  stipendLevel1?: TraineeTotal;

  /** Total number of postdoctoral stipends being requested, at stipend level 2 (automatically calculated). */
  @UI.label("Stipend Level 2")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.stipendLevel2]>,
      Path<[Period.postdocDegree, PostdocDegree.stipendLevel2]>
    ]>
  )
  stipendLevel2?: TraineeTotal;

  /** Total number of postdoctoral stipends being requested, at stipend level 3 (automatically calculated). */
  @UI.label("Stipend Level 3")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.stipendLevel3]>,
      Path<[Period.postdocDegree, PostdocDegree.stipendLevel3]>
    ]>
  )
  stipendLevel3?: TraineeTotal;

  /** Total number of postdoctoral stipends being requested, at stipend level 4 (automatically calculated). */
  @UI.label("Stipend Level 4")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.stipendLevel4]>,
      Path<[Period.postdocDegree, PostdocDegree.stipendLevel4]>
    ]>
  )
  stipendLevel4?: TraineeTotal;

  /** Total number of postdoctoral stipends being requested, at stipend level 5 (automatically calculated). */
  @UI.label("Stipend Level 5")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.stipendLevel5]>,
      Path<[Period.postdocDegree, PostdocDegree.stipendLevel5]>
    ]>
  )
  stipendLevel5?: TraineeTotal;

  /** Total number of postdoctoral stipends being requested, at stipend level 6 (automatically calculated). */
  @UI.label("Stipend Level 6")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.stipendLevel6]>,
      Path<[Period.postdocDegree, PostdocDegree.stipendLevel6]>
    ]>
  )
  stipendLevel6?: TraineeTotal;

  /** Total number of postdoctoral stipends being requested, at stipend level 7 (automatically calculated). */
  @UI.label("Stipend Level 7")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.stipendLevel7]>,
      Path<[Period.postdocDegree, PostdocDegree.stipendLevel7]>
    ]>
  )
  stipendLevel7?: TraineeTotal;

  /** Total dollar amount of postdoctoral stipends requested (automatically calculated). */
  @UI.label("Total Postdoctoral Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.stipends]>,
      Path<[Period.postdocDegree, PostdocDegree.stipends]>
    ]>
  )
  stipends?: BudgetTotalAmount;

  /** Total dollar amount of postdoctoral tuition and fees requested (automatically calculated). */
  @UI.label("Total Postdoctoral Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocNonDegree.tuitionAndFees]>,
      Path<[Period.postdocDegree, PostdocDegree.tuitionAndFees]>
    ]>
  )
  tuitionAndFees?: BudgetTotalAmount;
}

model CumulativePostdocTotal {
  /** Cumulative total dollar amount of postdoctoral stipends requested, for all budget periods (automatically calculated). */
  @UI.label("Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<Form.periods, Path<[Period.postdocTotal, PostdocTotal.stipends]>>>
  )
  stipends?: BudgetTotalAmount;

  /** Cumulative total dollar amount of postdoctoral tuition and fees requested, for all budget periods (automatically calculated). */
  @UI.label("Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.postdocTotal, PostdocTotal.tuitionAndFees]>
    >>
  )
  tuitionAndFees?: BudgetTotalAmount;
}

model OtherTrainees {
  /** Enter number of other, full time trainees. */
  @UI.label("Full Time")
  fullTime?: TraineeCount;

  /** Enter number of other, short term trainees. */
  @UI.label("Short Term")
  shortTerm?: TraineeCount;

  /** Enter the dollar amount of other stipends requested. */
  @UI.label("Stipends Requested ($)")
  stipends?: BudgetAmount;

  /** Enter the dollar amount of other tuition and fees requested. */
  @UI.label("Tuition/Fees Requested ($)")
  tuitionAndFees?: BudgetAmount;
}

model CumulativeOther {
  /** Cumulative dollar amount of other stipends requested, for all budget periods (automatically calculated). */
  @UI.label("Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<Form.periods, Path<[Period.other, OtherTrainees.stipends]>>>
  )
  stipends?: BudgetTotalAmount;

  /** Cumulative dollar amount of other tuition and fees requested, for all budget periods (automatically calculated). */
  @UI.label("Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<Form.periods, Path<[Period.other, OtherTrainees.tuitionAndFees]>>>
  )
  tuitionAndFees?: BudgetTotalAmount;
}

model OtherDirectCosts {
  /** Enter the dollar amount of trainee travel requested. */
  @UI.label("Trainee Travel")
  traineeTravel?: BudgetAmount;

  /** Enter the dollar amount of training related expenses requested. */
  @UI.label("Training Related Expenses")
  trainingRelatedExpenses?: BudgetAmount;

  /** If applicable, enter the dollar amount of direct costs from the R&R Budget form, for this organization. */
  @UI.label("Total Direct Costs from R&R Budget Form (if applicable)")
  researchDirectCosts?: BudgetAmount;

  /** If applicable, enter the dollar amount of consortium training costs requested. */
  @UI.label("Consortium Training Costs (if applicable)")
  consortiumTrainingCosts?: BudgetAmount;

  /** Total dollar amount of other direct costs requested (automatically calculated). */
  @UI.label("Total Other Direct Costs Requested")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      OtherDirectCosts.traineeTravel,
      OtherDirectCosts.trainingRelatedExpenses,
      OtherDirectCosts.researchDirectCosts,
      OtherDirectCosts.consortiumTrainingCosts
    ]>
  )
  total?: BudgetTotalAmount;
}

model CumulativeOtherDirectCosts {
  /** Cumulative dollar amount of trainee travel requested, for all budget periods (automatically calculated). */
  @UI.label("Trainee Travel")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.otherDirectCosts, OtherDirectCosts.traineeTravel]>
    >>
  )
  traineeTravel?: BudgetAmount;

  /** Cumulative dollar amount of training related expenses requested, for all budget periods (automatically calculated). */
  @UI.label("Training Related Expenses")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.otherDirectCosts, OtherDirectCosts.trainingRelatedExpenses]>
    >>
  )
  trainingRelatedExpenses?: BudgetAmount;

  /** Cumulative dollar amount of total direct costs from R&R budget form, for all budget periods (automatically calculated). */
  @UI.label("Total Direct Costs from R&R Budget Form (if applicable)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.otherDirectCosts, OtherDirectCosts.researchDirectCosts]>
    >>
  )
  researchDirectCosts?: BudgetAmount;

  /** Cumulative dollar amount of consortium training costs, for all budget periods (automatically calculated). */
  @UI.label("Consortium Training Costs (if applicable)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.otherDirectCosts, OtherDirectCosts.consortiumTrainingCosts]>
    >>
  )
  consortiumTrainingCosts?: BudgetAmount;

  /** Cumulative dollar amount of other direct costs requested, for all budget periods (automatically calculated). */
  @UI.label("Total Other Direct Costs Requested")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<Each<
      Form.periods,
      Path<[Period.otherDirectCosts, OtherDirectCosts.total]>
    >>
  )
  total?: BudgetTotalAmount;
}

model TrainingIndirectCost {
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
