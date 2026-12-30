import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/organization/index.tsp";
import "#questions/types/budget.tsp";

using SimplerForms;
using Questions.Types;
namespace Forms.Phs398TrainingBudget;

alias Form = Phs398TrainingBudget;

// =============================================================================
// ORGANIZATION
// =============================================================================

enum BudgetType {
  Project: "Project",
  Subaward: "Subaward/Consortium",
}

alias IsProject = Is<Form.budgetType, "eq", BudgetType.Project>;

alias IsSubaward = Is<Form.budgetType, "eq", BudgetType.Subaward>;

model Organization {
  /** This field uses the Unique Entity Identifier (UEI) for the applicant on this application. */
  @UI.label("UEI")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.prePopulate(Sgg.PrePopulationRule.uei)
  uei?: Questions.Organizations.OrgUei;

  /** Enter the subaward organization’s 12-character Unique Entity Identifier (UEI) from SAM.gov. This field is required for Subaward/Consortium. */
  @UI.label("Subaward UEI")
  subawardUei?: Questions.Organizations.OrgUei;

  @doc(CommonModel.PrefillHelp.Locked.Applicant.name)
  @UI.label("Organization Name from Cover")
  @UI.readOnly
  @Populate.value(If<Answered<CoverSheetOrgName>, CoverSheetOrgName>)
  coverName?: Questions.Organizations.OrgName;

  name?: Questions.Organizations.OrgName;

  /** Enter the legal name of the applicant that will undertake the assistance activity. */
  @UI.label("Subaward Organization Name")
  subawardName?: Questions.Organizations.OrgName;
}

alias CoverSheetOrgName = Path<[
  Population.Sources.common,
  CommonModel.Proposal.applicant,
  CommonModel.Applicant.organization,
  CommonModel.ApplicantOrganization.name
]>;

alias CopiedName = Path<[Form.organization, Organization.coverName]>;

alias HasCopiedName = Answered<CopiedName>;

// =============================================================================
// BUDGET PERIOD
// =============================================================================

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
  predocSingleDegree?: TraineeGroup;

  @UI.label("Predoctoral: Dual Degree")
  predocDualDegree?: TraineeGroup;

  @UI.label("Total Predoctoral")
  predocTotal?: PredocTotal;

  @UI.label("Postdoctoral: Non-degree Seeking")
  postdocNonDegree?: PostdocTrainees;

  @UI.label("Postdoctoral: Degree Seeking")
  postdocDegree?: PostdocTrainees;

  @UI.label("Total Postdoctoral")
  postdocTotal?: PostdocTotal;

  @UI.label("Other")
  other?: TraineeGroup;

  /** Total dollar amount of stipends requested (automatically calculated). */
  @UI.label("Total Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.undergraduate, Undergraduate.stipends]>,
      Path<[Period.predocTotal, PredocTotal.stipends]>,
      Path<[Period.postdocTotal, PostdocTotal.stipends]>,
      Path<[Period.other, TraineeGroup.stipends]>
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
      Path<[Period.other, TraineeGroup.tuitionAndFees]>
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
  @Populate.value(
    OtherDirectCosts.total,
    Sum<[
      Path<[Period.otherDirectCosts, OtherDirectCosts.traineeTravel]>,
      Path<[
        Period.otherDirectCosts,
        OtherDirectCosts.trainingRelatedExpenses
      ]>,
      Path<[Period.otherDirectCosts, OtherDirectCosts.researchDirectCosts]>,
      Path<[Period.otherDirectCosts, OtherDirectCosts.consortiumTrainingCosts]>
    ]>
  )
  otherDirectCosts?: OtherDirectCosts;

  @UI.label("Indirect (F&A) Cost 1")
  indirectCost1?: IndirectCost;

  @UI.label("Indirect (F&A) Cost 2")
  indirectCost2?: IndirectCost;

  @Populate.value(
    BudgetTotals.direct,
    Sum<[
      Period.stipendsAndTuition,
      Path<[Period.otherDirectCosts, OtherDirectCosts.total]>
    ]>
  )
  @Populate.value(
    BudgetTotals.indirect,
    Sum<[
      Path<[Period.indirectCost1, IndirectCost.fundsRequested]>,
      Path<[Period.indirectCost2, IndirectCost.fundsRequested]>
    ]>
  )
  @Populate.value(
    BudgetTotals.total,
    Sum<[
      Path<[Period.totals, BudgetTotals.direct]>,
      Path<[Period.totals, BudgetTotals.indirect]>
    ]>
  )
  totals?: BudgetTotals;
}

// =============================================================================
// TRAINEES
// =============================================================================

// Applicants enter these counts and amounts for each group in a budget period.

model TraineeGroup {
  /** Enter the number of full time trainees. */
  @UI.label("Full Time")
  fullTime?: TraineeCount;

  /** Enter the number of short term trainees. */
  @UI.label("Short Term")
  shortTerm?: TraineeCount;

  /** Enter the dollar amount of stipends requested. */
  @UI.label("Stipends Requested ($)")
  stipends?: BudgetAmount;

  /** Enter the dollar amount of tuition and fees requested. */
  @UI.label("Tuition/Fees Requested ($)")
  tuitionAndFees?: BudgetAmount;
}

model Undergraduate {
  ...TraineeGroup;

  /** Enter the number of undergraduate stipends requested at each level. */
  @UI.label("Number of Stipends per Level")
  stipendCounts?: UndergraduateStipendCounts;
}

model PostdocTrainees {
  /** Enter the number of full time trainees. */
  @UI.label("Full Time")
  fullTime?: TraineeCount;

  /** Enter the number of short term trainees. */
  @UI.label("Short Term")
  shortTerm?: TraineeCount;

  @UI.label("Number of Stipends per Level")
  stipendCounts?: StipendCounts;

  /** Enter the dollar amount of stipends requested. */
  @UI.label("Stipends Requested ($)")
  stipends?: BudgetAmount;

  /** Enter the dollar amount of tuition and fees requested. */
  @UI.label("Tuition/Fees Requested ($)")
  tuitionAndFees?: BudgetAmount;
}

@minValue(0)
@maxValue(999)
scalar TraineeCount extends int32;

// =============================================================================
// TRAINEE TOTALS
// =============================================================================

// SGG calculates these for each budget period.

model PredocTotal {
  /** Total number of predoctoral full time trainees (automatically calculated). */
  @UI.label("Full Time")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.predocSingleDegree, TraineeGroup.fullTime]>,
      Path<[Period.predocDualDegree, TraineeGroup.fullTime]>
    ]>
  )
  fullTime?: TraineeTotal;

  /** Total number of predoctoral short term trainees (automatically calculated). */
  @UI.label("Short Term")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.predocSingleDegree, TraineeGroup.shortTerm]>,
      Path<[Period.predocDualDegree, TraineeGroup.shortTerm]>
    ]>
  )
  shortTerm?: TraineeTotal;

  /** Total dollar amount of predoctoral stipends requested (automatically calculated). */
  @UI.label("Total Predoctoral Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.predocSingleDegree, TraineeGroup.stipends]>,
      Path<[Period.predocDualDegree, TraineeGroup.stipends]>
    ]>
  )
  stipends?: BudgetTotalAmount;

  /** Total dollar amount of predoctoral tuition and fees requested (automatically calculated). */
  @UI.label("Total Predoctoral Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.predocSingleDegree, TraineeGroup.tuitionAndFees]>,
      Path<[Period.predocDualDegree, TraineeGroup.tuitionAndFees]>
    ]>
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
      Path<[Period.postdocNonDegree, PostdocTrainees.fullTime]>,
      Path<[Period.postdocDegree, PostdocTrainees.fullTime]>
    ]>
  )
  fullTime?: TraineeTotal;

  /** Total number of postdoctoral short term trainees (automatically calculated). */
  @UI.label("Short Term")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocTrainees.shortTerm]>,
      Path<[Period.postdocDegree, PostdocTrainees.shortTerm]>
    ]>
  )
  shortTerm?: TraineeTotal;

  /** Total number of postdoctoral stipends requested at each level (automatically calculated). */
  @UI.label("Number of Stipends per Level")
  @UI.readOnly
  @Populate.value(StipendCountTotals.level0, SumPostdocs<StipendCounts.level0>)
  @Populate.value(StipendCountTotals.level1, SumPostdocs<StipendCounts.level1>)
  @Populate.value(StipendCountTotals.level2, SumPostdocs<StipendCounts.level2>)
  @Populate.value(StipendCountTotals.level3, SumPostdocs<StipendCounts.level3>)
  @Populate.value(StipendCountTotals.level4, SumPostdocs<StipendCounts.level4>)
  @Populate.value(StipendCountTotals.level5, SumPostdocs<StipendCounts.level5>)
  @Populate.value(StipendCountTotals.level6, SumPostdocs<StipendCounts.level6>)
  @Populate.value(StipendCountTotals.level7, SumPostdocs<StipendCounts.level7>)
  stipendCounts?: StipendCountTotals;

  /** Total dollar amount of postdoctoral stipends requested (automatically calculated). */
  @UI.label("Total Postdoctoral Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocTrainees.stipends]>,
      Path<[Period.postdocDegree, PostdocTrainees.stipends]>
    ]>
  )
  stipends?: BudgetTotalAmount;

  /** Total dollar amount of postdoctoral tuition and fees requested (automatically calculated). */
  @UI.label("Total Postdoctoral Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Populate.value(
    Sum<[
      Path<[Period.postdocNonDegree, PostdocTrainees.tuitionAndFees]>,
      Path<[Period.postdocDegree, PostdocTrainees.tuitionAndFees]>
    ]>
  )
  tuitionAndFees?: BudgetTotalAmount;
}

@Meta.role(ResponseRole.systemValue)
@minValue(0)
@maxValue(9999)
scalar TraineeTotal extends int32;

// =============================================================================
// STIPEND LEVELS
// =============================================================================

model UndergraduateStipendCounts {
  /** Enter the number of stipends requested at this level. */
  @UI.label("First-Year/Soph.")
  firstYearSophomore?: TraineeCount;

  /** Enter the number of stipends requested at this level. */
  @UI.label("Junior/Senior")
  juniorSenior?: TraineeCount;
}

model StipendCountsOf<
  Count extends TypeSpec.Reflection.Scalar,
  Help extends valueof string
> {
  @doc(Help)
  @UI.label("Stipend Level 0")
  level0?: Count;

  @doc(Help)
  @UI.label("Stipend Level 1")
  level1?: Count;

  @doc(Help)
  @UI.label("Stipend Level 2")
  level2?: Count;

  @doc(Help)
  @UI.label("Stipend Level 3")
  level3?: Count;

  @doc(Help)
  @UI.label("Stipend Level 4")
  level4?: Count;

  @doc(Help)
  @UI.label("Stipend Level 5")
  level5?: Count;

  @doc(Help)
  @UI.label("Stipend Level 6")
  level6?: Count;

  @doc(Help)
  @UI.label("Stipend Level 7")
  level7?: Count;
}

model StipendCounts is StipendCountsOf<
  TraineeCount,
  "Enter the number of stipends requested at this level."
>;

model StipendCountTotals is StipendCountsOf<
  TraineeTotal,
  "Total number of stipends requested at this level (automatically calculated)."
>;
@@UI.readOnly(StipendCountTotals.level0);
@@UI.readOnly(StipendCountTotals.level1);
@@UI.readOnly(StipendCountTotals.level2);
@@UI.readOnly(StipendCountTotals.level3);
@@UI.readOnly(StipendCountTotals.level4);
@@UI.readOnly(StipendCountTotals.level5);
@@UI.readOnly(StipendCountTotals.level6);
@@UI.readOnly(StipendCountTotals.level7);

alias SumPostdocs<Level extends TypeSpec.Reflection.ModelProperty> = Sum<[
  Path<[Period.postdocNonDegree, PostdocTrainees.stipendCounts, Level]>,
  Path<[Period.postdocDegree, PostdocTrainees.stipendCounts, Level]>
]>;

// =============================================================================
// OTHER DIRECT COSTS
// =============================================================================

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
  total?: BudgetTotalAmount;
}

// =============================================================================
// PROJECT TOTALS
// =============================================================================

// SGG calculates these across all budget periods.

model Totals {
  @UI.label("Undergraduate")
  @Populate.value(
    TraineeCosts.stipends,
    SumPeriods<Period.undergraduate, Undergraduate.stipends>
  )
  @Populate.value(
    TraineeCosts.tuitionAndFees,
    SumPeriods<Period.undergraduate, Undergraduate.tuitionAndFees>
  )
  undergraduate?: TraineeCosts;

  @UI.label("Predoctoral: Single Degree")
  @Populate.value(
    TraineeCosts.stipends,
    SumPeriods<Period.predocSingleDegree, TraineeGroup.stipends>
  )
  @Populate.value(
    TraineeCosts.tuitionAndFees,
    SumPeriods<Period.predocSingleDegree, TraineeGroup.tuitionAndFees>
  )
  predocSingleDegree?: TraineeCosts;

  @UI.label("Predoctoral: Dual Degree")
  @Populate.value(
    TraineeCosts.stipends,
    SumPeriods<Period.predocDualDegree, TraineeGroup.stipends>
  )
  @Populate.value(
    TraineeCosts.tuitionAndFees,
    SumPeriods<Period.predocDualDegree, TraineeGroup.tuitionAndFees>
  )
  predocDualDegree?: TraineeCosts;

  @UI.label("Total Predoctoral")
  @Populate.value(
    TraineeCosts.stipends,
    SumPeriods<Period.predocTotal, PredocTotal.stipends>
  )
  @Populate.value(
    TraineeCosts.tuitionAndFees,
    SumPeriods<Period.predocTotal, PredocTotal.tuitionAndFees>
  )
  predocTotal?: TraineeCosts;

  @UI.label("Postdoctoral: Non-degree Seeking")
  @Populate.value(
    TraineeCosts.stipends,
    SumPeriods<Period.postdocNonDegree, PostdocTrainees.stipends>
  )
  @Populate.value(
    TraineeCosts.tuitionAndFees,
    SumPeriods<Period.postdocNonDegree, PostdocTrainees.tuitionAndFees>
  )
  postdocNonDegree?: TraineeCosts;

  @UI.label("Postdoctoral: Degree Seeking")
  @Populate.value(
    TraineeCosts.stipends,
    SumPeriods<Period.postdocDegree, PostdocTrainees.stipends>
  )
  @Populate.value(
    TraineeCosts.tuitionAndFees,
    SumPeriods<Period.postdocDegree, PostdocTrainees.tuitionAndFees>
  )
  postdocDegree?: TraineeCosts;

  @UI.label("Total Postdoctoral")
  @Populate.value(
    TraineeCosts.stipends,
    SumPeriods<Period.postdocTotal, PostdocTotal.stipends>
  )
  @Populate.value(
    TraineeCosts.tuitionAndFees,
    SumPeriods<Period.postdocTotal, PostdocTotal.tuitionAndFees>
  )
  postdocTotal?: TraineeCosts;

  @UI.label("Other")
  @Populate.value(
    TraineeCosts.stipends,
    SumPeriods<Period.other, TraineeGroup.stipends>
  )
  @Populate.value(
    TraineeCosts.tuitionAndFees,
    SumPeriods<Period.other, TraineeGroup.tuitionAndFees>
  )
  other?: TraineeCosts;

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
  @UI.readOnly
  @Populate.value(
    OtherDirectCostTotals.traineeTravel,
    SumPeriods<Period.otherDirectCosts, OtherDirectCosts.traineeTravel>
  )
  @Populate.value(
    OtherDirectCostTotals.trainingRelatedExpenses,
    SumPeriods<
      Period.otherDirectCosts,
      OtherDirectCosts.trainingRelatedExpenses
    >
  )
  @Populate.value(
    OtherDirectCostTotals.researchDirectCosts,
    SumPeriods<Period.otherDirectCosts, OtherDirectCosts.researchDirectCosts>
  )
  @Populate.value(
    OtherDirectCostTotals.consortiumTrainingCosts,
    SumPeriods<
      Period.otherDirectCosts,
      OtherDirectCosts.consortiumTrainingCosts
    >
  )
  @Populate.value(
    OtherDirectCostTotals.total,
    SumPeriods<Period.otherDirectCosts, OtherDirectCosts.total>
  )
  otherDirectCosts?: OtherDirectCostTotals;

  ...BudgetTotals;
}

model OtherDirectCostTotals is OtherDirectCosts;
@@UI.readOnly(OtherDirectCostTotals.traineeTravel);
@@Meta.role(OtherDirectCostTotals.traineeTravel, ResponseRole.systemValue);
@@UI.readOnly(OtherDirectCostTotals.trainingRelatedExpenses);
@@Meta.role(
  OtherDirectCostTotals.trainingRelatedExpenses,
  ResponseRole.systemValue
);
@@UI.readOnly(OtherDirectCostTotals.researchDirectCosts);
@@Meta.role(
  OtherDirectCostTotals.researchDirectCosts,
  ResponseRole.systemValue
);
@@UI.readOnly(OtherDirectCostTotals.consortiumTrainingCosts);
@@Meta.role(
  OtherDirectCostTotals.consortiumTrainingCosts,
  ResponseRole.systemValue
);

model TraineeCosts {
  /** Cumulative dollar amount of stipends requested, for all budget periods (automatically calculated). */
  @UI.label("Stipends Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  stipends?: BudgetTotalAmount;

  /** Cumulative dollar amount of tuition and fees requested, for all budget periods (automatically calculated). */
  @UI.label("Tuition/Fees Requested ($)")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  tuitionAndFees?: BudgetTotalAmount;
}

alias SumPeriods<
  Group extends TypeSpec.Reflection.ModelProperty,
  Amount extends TypeSpec.Reflection.ModelProperty
> = Sum<Each<Form.periods, Path<[Group, Amount]>>>;
