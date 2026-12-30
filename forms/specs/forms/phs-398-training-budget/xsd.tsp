// XML follows the declared sequence in PHS398_TrainingBudget_2_0-V2.0.xsd.
import "./form.tsp";
import "@typespec/xml";
import "form-library-xml";
import "#mapping/targets.tsp";
import "#xsd/attachments.tsp";

using TypeSpec.Xml;
using SimplerForms;
namespace XSD.Phs398TrainingBudget;
alias F = Forms.Phs398TrainingBudget;
alias Form = F.Phs398TrainingBudget;

alias grantsGovXml = Mappings.Target.grantsGovXml;

@nsDeclarations
enum Namespaces {
  budget: "http://apply.grants.gov/forms/PHS398_TrainingBudget_2_0-V2.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
}

// =============================================================================
// ROOT ELEMENT
// =============================================================================

@ns(Namespaces.budget)
@name("PHS398_TrainingBudget_2_0")
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/PHS398_TrainingBudget_2_0-V2.0.xsd")
@Mapping.for(grantsGovXml, Form)
model Root {
  @name("SAMUEI")
  @Mapping.from(
    If<
      F.IsSubaward,
      Path<[Form.organization, F.Organization.subawardUei]>,
      Path<[Form.organization, F.Organization.uei]>
    >
  )
  samUei: string;

  @name("BudgetType")
  @Mapping.from(Form.budgetType)
  budgetType: string;

  @name("OrganizationName")
  @Mapping.from(
    If<
      F.IsProject,
      If<
        F.HasCopiedName,
        F.CopiedName,
        Path<[Form.organization, F.Organization.name]>
      >,
      Path<[Form.organization, F.Organization.subawardName]>
    >,
    When<Or<[F.IsProject, F.IsSubaward]>>
  )
  organizationName?: string;

  @name("BudgetYear")
  @Mapping.from(Form.periods)
  @maxItems(5)
  budgetYear?: WireBudgetYear[];

  @name("BudgetJustification")
  @Mapping.from(Form.justification)
  budgetJustification?: Att.AttachedFileDataType;

  @name("CumulativeUndergraduateStipendsRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.undergraduate, F.TraineeCosts.stipends]>
  )
  cumulativeUndergraduateStipendsRequested?: string;

  @name("CumulativeUndergraduateTuitionAndFeesRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.undergraduate, F.TraineeCosts.tuitionAndFees]>
  )
  cumulativeUndergraduateTuitionAndFeesRequested?: string;

  @name("CumulativePredocSingleDegreeStipendsRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.predocSingleDegree, F.TraineeCosts.stipends]>
  )
  cumulativePredocSingleDegreeStipendsRequested?: string;

  @name("CumulativePredocSingleDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.predocSingleDegree,
      F.TraineeCosts.tuitionAndFees
    ]>
  )
  cumulativePredocSingleDegreeTuitionAndFeesRequested?: string;

  @name("CumulativePredocDualDegreeStipendsRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.predocDualDegree, F.TraineeCosts.stipends]>
  )
  cumulativePredocDualDegreeStipendsRequested?: string;

  @name("CumulativePredocDualDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.predocDualDegree,
      F.TraineeCosts.tuitionAndFees
    ]>
  )
  cumulativePredocDualDegreeTuitionAndFeesRequested?: string;

  @name("CumulativePredocTotalStipendsRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.predocTotal, F.TraineeCosts.stipends]>
  )
  cumulativePredocTotalStipendsRequested?: string;

  @name("CumulativePredocTotalTuitionAndFeesRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.predocTotal, F.TraineeCosts.tuitionAndFees]>
  )
  cumulativePredocTotalTuitionAndFeesRequested?: string;

  @name("CumulativePostdocNonDegreeStipendsRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.postdocNonDegree, F.TraineeCosts.stipends]>
  )
  cumulativePostdocNonDegreeStipendsRequested?: string;

  @name("CumulativePostdocNonDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.postdocNonDegree,
      F.TraineeCosts.tuitionAndFees
    ]>
  )
  cumulativePostdocNonDegreeTuitionAndFeesRequested?: string;

  @name("CumulativePostdocDegreeStipendsRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.postdocDegree, F.TraineeCosts.stipends]>
  )
  cumulativePostdocDegreeStipendsRequested?: string;

  @name("CumulativePostdocDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.postdocDegree, F.TraineeCosts.tuitionAndFees]>
  )
  cumulativePostdocDegreeTuitionAndFeesRequested?: string;

  @name("CumulativePostdocTotalStipendsRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.postdocTotal, F.TraineeCosts.stipends]>
  )
  cumulativePostdocTotalStipendsRequested?: string;

  @name("CumulativePostdocTotalTuitionAndFeesRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.postdocTotal, F.TraineeCosts.tuitionAndFees]>
  )
  cumulativePostdocTotalTuitionAndFeesRequested?: string;

  @name("CumulativeOtherStipendsRequested")
  @Mapping.from(Path<[Form.totals, F.Totals.other, F.TraineeCosts.stipends]>)
  cumulativeOtherStipendsRequested?: string;

  @name("CumulativeOtherTuitionAndFeesRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.other, F.TraineeCosts.tuitionAndFees]>
  )
  cumulativeOtherTuitionAndFeesRequested?: string;

  @name("CumulativeTotalStipendsRequested")
  @Mapping.from(Path<[Form.totals, F.Totals.stipends]>)
  cumulativeTotalStipendsRequested?: string;

  @name("CumulativeTuitionAndFeesRequested")
  @Mapping.from(Path<[Form.totals, F.Totals.tuitionAndFees]>)
  cumulativeTuitionAndFeesRequested?: string;

  @name("CumulativeTotalStipendsAndTuitionFeesRequested")
  @Mapping.from(Path<[Form.totals, F.Totals.stipendsAndTuition]>)
  cumulativeTotalStipendsAndTuitionFeesRequested?: string;

  @name("CumulativeTraineeTravelRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.otherDirectCosts,
      F.OtherDirectCostTotals.traineeTravel
    ]>
  )
  cumulativeTraineeTravelRequested?: string;

  @name("CumulativeTrainingRelatedExpensesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.otherDirectCosts,
      F.OtherDirectCostTotals.trainingRelatedExpenses
    ]>
  )
  cumulativeTrainingRelatedExpensesRequested?: string;

  @name("CumulativeResearchDirectCostsRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.otherDirectCosts,
      F.OtherDirectCostTotals.researchDirectCosts
    ]>
  )
  cumulativeResearchDirectCostsRequested?: string;

  @name("CumulativeConsortiumTrainingCostsRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.otherDirectCosts,
      F.OtherDirectCostTotals.consortiumTrainingCosts
    ]>
  )
  cumulativeConsortiumTrainingCostsRequested?: string;

  @name("CumulativeTotalOtherDirectCostsRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.otherDirectCosts,
      F.OtherDirectCostTotals.total
    ]>
  )
  cumulativeTotalOtherDirectCostsRequested?: string;

  @name("CumulativeTotalDirectCostsRequested")
  @Mapping.from(Path<[Form.totals, F.Totals.direct]>)
  cumulativeTotalDirectCostsRequested?: string;

  @name("CumulativeTotalIndirectCostsRequested")
  @Mapping.from(Path<[Form.totals, F.Totals.indirect]>)
  cumulativeTotalIndirectCostsRequested?: string;

  @name("CumulativeTotalDirectAndIndirectCostsRequested")
  @Mapping.from(Path<[Form.totals, F.Totals.total]>)
  cumulativeTotalDirectAndIndirectCostsRequested?: string;

  @name("FormVersion")
  @attribute
  formVersion: "2.0";
}

// =============================================================================
// BUDGET PERIOD
// =============================================================================

@ns(Namespaces.budget)
model WireBudgetYear {
  @name("PeriodStartDate")
  @Mapping.from(F.Period.startDate)
  periodStartDate: plainDate;

  @name("PeriodEndDate")
  @Mapping.from(F.Period.endDate)
  periodEndDate: plainDate;

  @name("UndergraduateNumFullTime")
  @Mapping.from(Path<[F.Period.undergraduate, F.Undergraduate.fullTime]>)
  undergraduateNumFullTime?: int32;

  @name("UndergraduateNumShortTerm")
  @Mapping.from(Path<[F.Period.undergraduate, F.Undergraduate.shortTerm]>)
  undergraduateNumShortTerm?: int32;

  @name("UndergraduateStipendsRequested")
  @Mapping.from(Path<[F.Period.undergraduate, F.Undergraduate.stipends]>)
  undergraduateStipendsRequested?: string;

  @name("UndergraduateTuitionAndFeesRequested")
  @Mapping.from(Path<[F.Period.undergraduate, F.Undergraduate.tuitionAndFees]>)
  undergraduateTuitionAndFeesRequested?: string;

  @name("UndergraduateNumFirstYearSophomoreStipends")
  @Mapping.from(
    Path<[
      F.Period.undergraduate,
      F.Undergraduate.stipendCounts,
      F.UndergraduateStipendCounts.firstYearSophomore
    ]>
  )
  undergraduateNumFirstYearSophomoreStipends?: int32;

  @name("UndergraduateNumJuniorSeniorStipends")
  @Mapping.from(
    Path<[
      F.Period.undergraduate,
      F.Undergraduate.stipendCounts,
      F.UndergraduateStipendCounts.juniorSenior
    ]>
  )
  undergraduateNumJuniorSeniorStipends?: int32;

  @name("PredocSingleDegreeNumFullTime")
  @Mapping.from(Path<[F.Period.predocSingleDegree, F.TraineeGroup.fullTime]>)
  predocSingleDegreeNumFullTime?: int32;

  @name("PredocSingleDegreeNumShortTerm")
  @Mapping.from(Path<[F.Period.predocSingleDegree, F.TraineeGroup.shortTerm]>)
  predocSingleDegreeNumShortTerm?: int32;

  @name("PredocSingleDegreeStipendsRequested")
  @Mapping.from(Path<[F.Period.predocSingleDegree, F.TraineeGroup.stipends]>)
  predocSingleDegreeStipendsRequested?: string;

  @name("PredocSingleDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[F.Period.predocSingleDegree, F.TraineeGroup.tuitionAndFees]>
  )
  predocSingleDegreeTuitionAndFeesRequested?: string;

  @name("PredocDualDegreeNumFullTime")
  @Mapping.from(Path<[F.Period.predocDualDegree, F.TraineeGroup.fullTime]>)
  predocDualDegreeNumFullTime?: int32;

  @name("PredocDualDegreeNumShortTerm")
  @Mapping.from(Path<[F.Period.predocDualDegree, F.TraineeGroup.shortTerm]>)
  predocDualDegreeNumShortTerm?: int32;

  @name("PredocDualDegreeStipendsRequested")
  @Mapping.from(Path<[F.Period.predocDualDegree, F.TraineeGroup.stipends]>)
  predocDualDegreeStipendsRequested?: string;

  @name("PredocDualDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[F.Period.predocDualDegree, F.TraineeGroup.tuitionAndFees]>
  )
  predocDualDegreeTuitionAndFeesRequested?: string;

  @name("PredocTotalNumFullTime")
  @Mapping.from(Path<[F.Period.predocTotal, F.PredocTotal.fullTime]>)
  predocTotalNumFullTime?: int32;

  @name("PredocTotalNumShortTerm")
  @Mapping.from(Path<[F.Period.predocTotal, F.PredocTotal.shortTerm]>)
  predocTotalNumShortTerm?: int32;

  @name("PredocTotalStipendsRequested")
  @Mapping.from(Path<[F.Period.predocTotal, F.PredocTotal.stipends]>)
  predocTotalStipendsRequested?: string;

  @name("PredocTotalTuitionAndFeesRequested")
  @Mapping.from(Path<[F.Period.predocTotal, F.PredocTotal.tuitionAndFees]>)
  predocTotalTuitionAndFeesRequested?: string;

  @name("PostdocNumNonDegreeFullTime")
  @Mapping.from(Path<[F.Period.postdocNonDegree, F.PostdocTrainees.fullTime]>)
  postdocNumNonDegreeFullTime?: int32;

  @name("PostdocNumNonDegreeShortTerm")
  @Mapping.from(Path<[F.Period.postdocNonDegree, F.PostdocTrainees.shortTerm]>)
  postdocNumNonDegreeShortTerm?: int32;

  @name("PostdocNumNonDegreeStipendLevel0")
  @Mapping.from(
    Path<[
      F.Period.postdocNonDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level0
    ]>
  )
  postdocNumNonDegreeStipendLevel0?: int32;

  @name("PostdocNumNonDegreeStipendLevel1")
  @Mapping.from(
    Path<[
      F.Period.postdocNonDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level1
    ]>
  )
  postdocNumNonDegreeStipendLevel1?: int32;

  @name("PostdocNumNonDegreeStipendLevel2")
  @Mapping.from(
    Path<[
      F.Period.postdocNonDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level2
    ]>
  )
  postdocNumNonDegreeStipendLevel2?: int32;

  @name("PostdocNumNonDegreeStipendLevel3")
  @Mapping.from(
    Path<[
      F.Period.postdocNonDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level3
    ]>
  )
  postdocNumNonDegreeStipendLevel3?: int32;

  @name("PostdocNumNonDegreeStipendLevel4")
  @Mapping.from(
    Path<[
      F.Period.postdocNonDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level4
    ]>
  )
  postdocNumNonDegreeStipendLevel4?: int32;

  @name("PostdocNumNonDegreeStipendLevel5")
  @Mapping.from(
    Path<[
      F.Period.postdocNonDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level5
    ]>
  )
  postdocNumNonDegreeStipendLevel5?: int32;

  @name("PostdocNumNonDegreeStipendLevel6")
  @Mapping.from(
    Path<[
      F.Period.postdocNonDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level6
    ]>
  )
  postdocNumNonDegreeStipendLevel6?: int32;

  @name("PostdocNumNonDegreeStipendLevel7")
  @Mapping.from(
    Path<[
      F.Period.postdocNonDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level7
    ]>
  )
  postdocNumNonDegreeStipendLevel7?: int32;

  @name("PostdocNonDegreeStipendsRequested")
  @Mapping.from(Path<[F.Period.postdocNonDegree, F.PostdocTrainees.stipends]>)
  postdocNonDegreeStipendsRequested?: string;

  @name("PostdocNonDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[F.Period.postdocNonDegree, F.PostdocTrainees.tuitionAndFees]>
  )
  postdocNonDegreeTuitionAndFeesRequested?: string;

  @name("PostdocNumDegreeFullTime")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocTrainees.fullTime]>)
  postdocNumDegreeFullTime?: int32;

  @name("PostdocNumDegreeShortTerm")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocTrainees.shortTerm]>)
  postdocNumDegreeShortTerm?: int32;

  @name("PostdocNumDegreeStipendLevel0")
  @Mapping.from(
    Path<[
      F.Period.postdocDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level0
    ]>
  )
  postdocNumDegreeStipendLevel0?: int32;

  @name("PostdocNumDegreeStipendLevel1")
  @Mapping.from(
    Path<[
      F.Period.postdocDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level1
    ]>
  )
  postdocNumDegreeStipendLevel1?: int32;

  @name("PostdocNumDegreeStipendLevel2")
  @Mapping.from(
    Path<[
      F.Period.postdocDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level2
    ]>
  )
  postdocNumDegreeStipendLevel2?: int32;

  @name("PostdocNumDegreeStipendLevel3")
  @Mapping.from(
    Path<[
      F.Period.postdocDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level3
    ]>
  )
  postdocNumDegreeStipendLevel3?: int32;

  @name("PostdocNumDegreeStipendLevel4")
  @Mapping.from(
    Path<[
      F.Period.postdocDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level4
    ]>
  )
  postdocNumDegreeStipendLevel4?: int32;

  @name("PostdocNumDegreeStipendLevel5")
  @Mapping.from(
    Path<[
      F.Period.postdocDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level5
    ]>
  )
  postdocNumDegreeStipendLevel5?: int32;

  @name("PostdocNumDegreeStipendLevel6")
  @Mapping.from(
    Path<[
      F.Period.postdocDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level6
    ]>
  )
  postdocNumDegreeStipendLevel6?: int32;

  @name("PostdocNumDegreeStipendLevel7")
  @Mapping.from(
    Path<[
      F.Period.postdocDegree,
      F.PostdocTrainees.stipendCounts,
      F.StipendCounts.level7
    ]>
  )
  postdocNumDegreeStipendLevel7?: int32;

  @name("PostdocDegreeStipendsRequested")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocTrainees.stipends]>)
  postdocDegreeStipendsRequested?: string;

  @name("PostdocDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[F.Period.postdocDegree, F.PostdocTrainees.tuitionAndFees]>
  )
  postdocDegreeTuitionAndFeesRequested?: string;

  @name("PostdocTotalFullTime")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.fullTime]>)
  postdocTotalFullTime?: int32;

  @name("PostdocTotalShortTerm")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.shortTerm]>)
  postdocTotalShortTerm?: int32;

  @name("PostdocTotalStipendLevel0")
  @Mapping.from(
    Path<[
      F.Period.postdocTotal,
      F.PostdocTotal.stipendCounts,
      F.StipendCountTotals.level0
    ]>
  )
  postdocTotalStipendLevel0?: int32;

  @name("PostdocTotalStipendLevel1")
  @Mapping.from(
    Path<[
      F.Period.postdocTotal,
      F.PostdocTotal.stipendCounts,
      F.StipendCountTotals.level1
    ]>
  )
  postdocTotalStipendLevel1?: int32;

  @name("PostdocTotalStipendLevel2")
  @Mapping.from(
    Path<[
      F.Period.postdocTotal,
      F.PostdocTotal.stipendCounts,
      F.StipendCountTotals.level2
    ]>
  )
  postdocTotalStipendLevel2?: int32;

  @name("PostdocTotalStipendLevel3")
  @Mapping.from(
    Path<[
      F.Period.postdocTotal,
      F.PostdocTotal.stipendCounts,
      F.StipendCountTotals.level3
    ]>
  )
  postdocTotalStipendLevel3?: int32;

  @name("PostdocTotalStipendLevel4")
  @Mapping.from(
    Path<[
      F.Period.postdocTotal,
      F.PostdocTotal.stipendCounts,
      F.StipendCountTotals.level4
    ]>
  )
  postdocTotalStipendLevel4?: int32;

  @name("PostdocTotalStipendLevel5")
  @Mapping.from(
    Path<[
      F.Period.postdocTotal,
      F.PostdocTotal.stipendCounts,
      F.StipendCountTotals.level5
    ]>
  )
  postdocTotalStipendLevel5?: int32;

  @name("PostdocTotalStipendLevel6")
  @Mapping.from(
    Path<[
      F.Period.postdocTotal,
      F.PostdocTotal.stipendCounts,
      F.StipendCountTotals.level6
    ]>
  )
  postdocTotalStipendLevel6?: int32;

  @name("PostdocTotalStipendLevel7")
  @Mapping.from(
    Path<[
      F.Period.postdocTotal,
      F.PostdocTotal.stipendCounts,
      F.StipendCountTotals.level7
    ]>
  )
  postdocTotalStipendLevel7?: int32;

  @name("PostdocTotalStipendsRequested")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.stipends]>)
  postdocTotalStipendsRequested?: string;

  @name("PostdocTotalTuitionAndFeesRequested")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.tuitionAndFees]>)
  postdocTotalTuitionAndFeesRequested?: string;

  @name("OtherNumFullTime")
  @Mapping.from(Path<[F.Period.other, F.TraineeGroup.fullTime]>)
  otherNumFullTime?: int32;

  @name("OtherNumShortTerm")
  @Mapping.from(Path<[F.Period.other, F.TraineeGroup.shortTerm]>)
  otherNumShortTerm?: int32;

  @name("OtherStipendsRequested")
  @Mapping.from(Path<[F.Period.other, F.TraineeGroup.stipends]>)
  otherStipendsRequested?: string;

  @name("OtherTuitionAndFeesRequested")
  @Mapping.from(Path<[F.Period.other, F.TraineeGroup.tuitionAndFees]>)
  otherTuitionAndFeesRequested?: string;

  @name("TotalStipendsRequested")
  @Mapping.from(F.Period.stipends)
  totalStipendsRequested?: string;

  @name("TotalTuitionAndFeesRequested")
  @Mapping.from(F.Period.tuitionAndFees)
  totalTuitionAndFeesRequested?: string;

  @name("TotalStipendsAndTuitionFeesRequested")
  @Mapping.from(F.Period.stipendsAndTuition)
  totalStipendsAndTuitionFeesRequested?: string;

  @name("TraineeTravelRequested")
  @Mapping.from(
    Path<[F.Period.otherDirectCosts, F.OtherDirectCosts.traineeTravel]>
  )
  traineeTravelRequested?: string;

  @name("TrainingRelatedExpensesRequested")
  @Mapping.from(
    Path<[
      F.Period.otherDirectCosts,
      F.OtherDirectCosts.trainingRelatedExpenses
    ]>
  )
  trainingRelatedExpensesRequested?: string;

  @name("ResearchDirectCostsRequested")
  @Mapping.from(
    Path<[F.Period.otherDirectCosts, F.OtherDirectCosts.researchDirectCosts]>
  )
  researchDirectCostsRequested?: string;

  @name("ConsortiumTrainingCostsRequested")
  @Mapping.from(
    Path<[
      F.Period.otherDirectCosts,
      F.OtherDirectCosts.consortiumTrainingCosts
    ]>
  )
  consortiumTrainingCostsRequested?: string;

  @name("TotalOtherDirectCostsRequested")
  @Mapping.from(Path<[F.Period.otherDirectCosts, F.OtherDirectCosts.total]>)
  totalOtherDirectCostsRequested?: string;

  @name("TotalDirectCostsRequested")
  @Mapping.from(Path<[F.Period.totals, Questions.Types.BudgetTotals.direct]>)
  totalDirectCostsRequested?: string;

  @name("IndirectCostType1")
  @Mapping.from(
    Path<[F.Period.indirectCost1, Questions.Types.IndirectCost.type]>
  )
  indirectCostType1?: string;

  @name("IndirectCostBase1")
  @Mapping.from(
    Path<[F.Period.indirectCost1, Questions.Types.IndirectCost.base]>
  )
  indirectCostBase1?: string;

  @name("IndirectCostRate1")
  @Mapping.from(
    Path<[F.Period.indirectCost1, Questions.Types.IndirectCost.rate]>
  )
  indirectCostRate1?: string;

  @name("IndirectCostFundsRequested1")
  @Mapping.from(
    Path<[F.Period.indirectCost1, Questions.Types.IndirectCost.fundsRequested]>
  )
  indirectCostFundsRequested1?: string;

  @name("IndirectCostType2")
  @Mapping.from(
    Path<[F.Period.indirectCost2, Questions.Types.IndirectCost.type]>
  )
  indirectCostType2?: string;

  @name("IndirectCostBase2")
  @Mapping.from(
    Path<[F.Period.indirectCost2, Questions.Types.IndirectCost.base]>
  )
  indirectCostBase2?: string;

  @name("IndirectCostRate2")
  @Mapping.from(
    Path<[F.Period.indirectCost2, Questions.Types.IndirectCost.rate]>
  )
  indirectCostRate2?: string;

  @name("IndirectCostFundsRequested2")
  @Mapping.from(
    Path<[F.Period.indirectCost2, Questions.Types.IndirectCost.fundsRequested]>
  )
  indirectCostFundsRequested2?: string;

  @name("TotalIndirectCostsRequested")
  @Mapping.from(Path<[F.Period.totals, Questions.Types.BudgetTotals.indirect]>)
  totalIndirectCostsRequested?: string;

  @name("TotalDirectAndIndirectCostsRequested")
  @Mapping.from(Path<[F.Period.totals, Questions.Types.BudgetTotals.total]>)
  totalDirectAndIndirectCostsRequested?: string;
}
