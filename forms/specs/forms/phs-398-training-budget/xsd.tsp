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
    Path<[
      Form.totals,
      F.Totals.undergraduate,
      F.CumulativeUndergraduate.stipends
    ]>
  )
  cumulativeUndergraduateStipendsRequested?: string;

  @name("CumulativeUndergraduateTuitionAndFeesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.undergraduate,
      F.CumulativeUndergraduate.tuitionAndFees
    ]>
  )
  cumulativeUndergraduateTuitionAndFeesRequested?: string;

  @name("CumulativePredocSingleDegreeStipendsRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.predocSingleDegree,
      F.CumulativePredocSingleDegree.stipends
    ]>
  )
  cumulativePredocSingleDegreeStipendsRequested?: string;

  @name("CumulativePredocSingleDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.predocSingleDegree,
      F.CumulativePredocSingleDegree.tuitionAndFees
    ]>
  )
  cumulativePredocSingleDegreeTuitionAndFeesRequested?: string;

  @name("CumulativePredocDualDegreeStipendsRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.predocDualDegree,
      F.CumulativePredocDualDegree.stipends
    ]>
  )
  cumulativePredocDualDegreeStipendsRequested?: string;

  @name("CumulativePredocDualDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.predocDualDegree,
      F.CumulativePredocDualDegree.tuitionAndFees
    ]>
  )
  cumulativePredocDualDegreeTuitionAndFeesRequested?: string;

  @name("CumulativePredocTotalStipendsRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.predocTotal, F.CumulativePredocTotal.stipends]>
  )
  cumulativePredocTotalStipendsRequested?: string;

  @name("CumulativePredocTotalTuitionAndFeesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.predocTotal,
      F.CumulativePredocTotal.tuitionAndFees
    ]>
  )
  cumulativePredocTotalTuitionAndFeesRequested?: string;

  @name("CumulativePostdocNonDegreeStipendsRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.postdocNonDegree,
      F.CumulativePostdocNonDegree.stipends
    ]>
  )
  cumulativePostdocNonDegreeStipendsRequested?: string;

  @name("CumulativePostdocNonDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.postdocNonDegree,
      F.CumulativePostdocNonDegree.tuitionAndFees
    ]>
  )
  cumulativePostdocNonDegreeTuitionAndFeesRequested?: string;

  @name("CumulativePostdocDegreeStipendsRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.postdocDegree,
      F.CumulativePostdocDegree.stipends
    ]>
  )
  cumulativePostdocDegreeStipendsRequested?: string;

  @name("CumulativePostdocDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.postdocDegree,
      F.CumulativePostdocDegree.tuitionAndFees
    ]>
  )
  cumulativePostdocDegreeTuitionAndFeesRequested?: string;

  @name("CumulativePostdocTotalStipendsRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.postdocTotal,
      F.CumulativePostdocTotal.stipends
    ]>
  )
  cumulativePostdocTotalStipendsRequested?: string;

  @name("CumulativePostdocTotalTuitionAndFeesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.postdocTotal,
      F.CumulativePostdocTotal.tuitionAndFees
    ]>
  )
  cumulativePostdocTotalTuitionAndFeesRequested?: string;

  @name("CumulativeOtherStipendsRequested")
  @Mapping.from(Path<[Form.totals, F.Totals.other, F.CumulativeOther.stipends]>)
  cumulativeOtherStipendsRequested?: string;

  @name("CumulativeOtherTuitionAndFeesRequested")
  @Mapping.from(
    Path<[Form.totals, F.Totals.other, F.CumulativeOther.tuitionAndFees]>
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
      F.CumulativeOtherDirectCosts.traineeTravel
    ]>
  )
  cumulativeTraineeTravelRequested?: string;

  @name("CumulativeTrainingRelatedExpensesRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.otherDirectCosts,
      F.CumulativeOtherDirectCosts.trainingRelatedExpenses
    ]>
  )
  cumulativeTrainingRelatedExpensesRequested?: string;

  @name("CumulativeResearchDirectCostsRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.otherDirectCosts,
      F.CumulativeOtherDirectCosts.researchDirectCosts
    ]>
  )
  cumulativeResearchDirectCostsRequested?: string;

  @name("CumulativeConsortiumTrainingCostsRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.otherDirectCosts,
      F.CumulativeOtherDirectCosts.consortiumTrainingCosts
    ]>
  )
  cumulativeConsortiumTrainingCostsRequested?: string;

  @name("CumulativeTotalOtherDirectCostsRequested")
  @Mapping.from(
    Path<[
      Form.totals,
      F.Totals.otherDirectCosts,
      F.CumulativeOtherDirectCosts.total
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
    Path<[F.Period.undergraduate, F.Undergraduate.firstYearSophomore]>
  )
  undergraduateNumFirstYearSophomoreStipends?: int32;

  @name("UndergraduateNumJuniorSeniorStipends")
  @Mapping.from(Path<[F.Period.undergraduate, F.Undergraduate.juniorSenior]>)
  undergraduateNumJuniorSeniorStipends?: int32;

  @name("PredocSingleDegreeNumFullTime")
  @Mapping.from(
    Path<[F.Period.predocSingleDegree, F.PredocSingleDegree.fullTime]>
  )
  predocSingleDegreeNumFullTime?: int32;

  @name("PredocSingleDegreeNumShortTerm")
  @Mapping.from(
    Path<[F.Period.predocSingleDegree, F.PredocSingleDegree.shortTerm]>
  )
  predocSingleDegreeNumShortTerm?: int32;

  @name("PredocSingleDegreeStipendsRequested")
  @Mapping.from(
    Path<[F.Period.predocSingleDegree, F.PredocSingleDegree.stipends]>
  )
  predocSingleDegreeStipendsRequested?: string;

  @name("PredocSingleDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[F.Period.predocSingleDegree, F.PredocSingleDegree.tuitionAndFees]>
  )
  predocSingleDegreeTuitionAndFeesRequested?: string;

  @name("PredocDualDegreeNumFullTime")
  @Mapping.from(Path<[F.Period.predocDualDegree, F.PredocDualDegree.fullTime]>)
  predocDualDegreeNumFullTime?: int32;

  @name("PredocDualDegreeNumShortTerm")
  @Mapping.from(Path<[F.Period.predocDualDegree, F.PredocDualDegree.shortTerm]>)
  predocDualDegreeNumShortTerm?: int32;

  @name("PredocDualDegreeStipendsRequested")
  @Mapping.from(Path<[F.Period.predocDualDegree, F.PredocDualDegree.stipends]>)
  predocDualDegreeStipendsRequested?: string;

  @name("PredocDualDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[F.Period.predocDualDegree, F.PredocDualDegree.tuitionAndFees]>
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
  @Mapping.from(Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.fullTime]>)
  postdocNumNonDegreeFullTime?: int32;

  @name("PostdocNumNonDegreeShortTerm")
  @Mapping.from(Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.shortTerm]>)
  postdocNumNonDegreeShortTerm?: int32;

  @name("PostdocNumNonDegreeStipendLevel0")
  @Mapping.from(
    Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.stipendLevel0]>
  )
  postdocNumNonDegreeStipendLevel0?: int32;

  @name("PostdocNumNonDegreeStipendLevel1")
  @Mapping.from(
    Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.stipendLevel1]>
  )
  postdocNumNonDegreeStipendLevel1?: int32;

  @name("PostdocNumNonDegreeStipendLevel2")
  @Mapping.from(
    Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.stipendLevel2]>
  )
  postdocNumNonDegreeStipendLevel2?: int32;

  @name("PostdocNumNonDegreeStipendLevel3")
  @Mapping.from(
    Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.stipendLevel3]>
  )
  postdocNumNonDegreeStipendLevel3?: int32;

  @name("PostdocNumNonDegreeStipendLevel4")
  @Mapping.from(
    Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.stipendLevel4]>
  )
  postdocNumNonDegreeStipendLevel4?: int32;

  @name("PostdocNumNonDegreeStipendLevel5")
  @Mapping.from(
    Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.stipendLevel5]>
  )
  postdocNumNonDegreeStipendLevel5?: int32;

  @name("PostdocNumNonDegreeStipendLevel6")
  @Mapping.from(
    Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.stipendLevel6]>
  )
  postdocNumNonDegreeStipendLevel6?: int32;

  @name("PostdocNumNonDegreeStipendLevel7")
  @Mapping.from(
    Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.stipendLevel7]>
  )
  postdocNumNonDegreeStipendLevel7?: int32;

  @name("PostdocNonDegreeStipendsRequested")
  @Mapping.from(Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.stipends]>)
  postdocNonDegreeStipendsRequested?: string;

  @name("PostdocNonDegreeTuitionAndFeesRequested")
  @Mapping.from(
    Path<[F.Period.postdocNonDegree, F.PostdocNonDegree.tuitionAndFees]>
  )
  postdocNonDegreeTuitionAndFeesRequested?: string;

  @name("PostdocNumDegreeFullTime")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.fullTime]>)
  postdocNumDegreeFullTime?: int32;

  @name("PostdocNumDegreeShortTerm")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.shortTerm]>)
  postdocNumDegreeShortTerm?: int32;

  @name("PostdocNumDegreeStipendLevel0")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.stipendLevel0]>)
  postdocNumDegreeStipendLevel0?: int32;

  @name("PostdocNumDegreeStipendLevel1")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.stipendLevel1]>)
  postdocNumDegreeStipendLevel1?: int32;

  @name("PostdocNumDegreeStipendLevel2")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.stipendLevel2]>)
  postdocNumDegreeStipendLevel2?: int32;

  @name("PostdocNumDegreeStipendLevel3")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.stipendLevel3]>)
  postdocNumDegreeStipendLevel3?: int32;

  @name("PostdocNumDegreeStipendLevel4")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.stipendLevel4]>)
  postdocNumDegreeStipendLevel4?: int32;

  @name("PostdocNumDegreeStipendLevel5")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.stipendLevel5]>)
  postdocNumDegreeStipendLevel5?: int32;

  @name("PostdocNumDegreeStipendLevel6")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.stipendLevel6]>)
  postdocNumDegreeStipendLevel6?: int32;

  @name("PostdocNumDegreeStipendLevel7")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.stipendLevel7]>)
  postdocNumDegreeStipendLevel7?: int32;

  @name("PostdocDegreeStipendsRequested")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.stipends]>)
  postdocDegreeStipendsRequested?: string;

  @name("PostdocDegreeTuitionAndFeesRequested")
  @Mapping.from(Path<[F.Period.postdocDegree, F.PostdocDegree.tuitionAndFees]>)
  postdocDegreeTuitionAndFeesRequested?: string;

  @name("PostdocTotalFullTime")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.fullTime]>)
  postdocTotalFullTime?: int32;

  @name("PostdocTotalShortTerm")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.shortTerm]>)
  postdocTotalShortTerm?: int32;

  @name("PostdocTotalStipendLevel0")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.stipendLevel0]>)
  postdocTotalStipendLevel0?: int32;

  @name("PostdocTotalStipendLevel1")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.stipendLevel1]>)
  postdocTotalStipendLevel1?: int32;

  @name("PostdocTotalStipendLevel2")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.stipendLevel2]>)
  postdocTotalStipendLevel2?: int32;

  @name("PostdocTotalStipendLevel3")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.stipendLevel3]>)
  postdocTotalStipendLevel3?: int32;

  @name("PostdocTotalStipendLevel4")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.stipendLevel4]>)
  postdocTotalStipendLevel4?: int32;

  @name("PostdocTotalStipendLevel5")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.stipendLevel5]>)
  postdocTotalStipendLevel5?: int32;

  @name("PostdocTotalStipendLevel6")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.stipendLevel6]>)
  postdocTotalStipendLevel6?: int32;

  @name("PostdocTotalStipendLevel7")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.stipendLevel7]>)
  postdocTotalStipendLevel7?: int32;

  @name("PostdocTotalStipendsRequested")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.stipends]>)
  postdocTotalStipendsRequested?: string;

  @name("PostdocTotalTuitionAndFeesRequested")
  @Mapping.from(Path<[F.Period.postdocTotal, F.PostdocTotal.tuitionAndFees]>)
  postdocTotalTuitionAndFeesRequested?: string;

  @name("OtherNumFullTime")
  @Mapping.from(Path<[F.Period.other, F.OtherTrainees.fullTime]>)
  otherNumFullTime?: int32;

  @name("OtherNumShortTerm")
  @Mapping.from(Path<[F.Period.other, F.OtherTrainees.shortTerm]>)
  otherNumShortTerm?: int32;

  @name("OtherStipendsRequested")
  @Mapping.from(Path<[F.Period.other, F.OtherTrainees.stipends]>)
  otherStipendsRequested?: string;

  @name("OtherTuitionAndFeesRequested")
  @Mapping.from(Path<[F.Period.other, F.OtherTrainees.tuitionAndFees]>)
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
  @Mapping.from(F.Period.directTotal)
  totalDirectCostsRequested?: string;

  @name("IndirectCostType1")
  @Mapping.from(Path<[F.Period.indirectCost1, F.TrainingIndirectCost.type]>)
  indirectCostType1?: string;

  @name("IndirectCostBase1")
  @Mapping.from(Path<[F.Period.indirectCost1, F.TrainingIndirectCost.base]>)
  indirectCostBase1?: string;

  @name("IndirectCostRate1")
  @Mapping.from(Path<[F.Period.indirectCost1, F.TrainingIndirectCost.rate]>)
  indirectCostRate1?: string;

  @name("IndirectCostFundsRequested1")
  @Mapping.from(
    Path<[F.Period.indirectCost1, F.TrainingIndirectCost.fundsRequested]>
  )
  indirectCostFundsRequested1?: string;

  @name("IndirectCostType2")
  @Mapping.from(Path<[F.Period.indirectCost2, F.TrainingIndirectCost.type]>)
  indirectCostType2?: string;

  @name("IndirectCostBase2")
  @Mapping.from(Path<[F.Period.indirectCost2, F.TrainingIndirectCost.base]>)
  indirectCostBase2?: string;

  @name("IndirectCostRate2")
  @Mapping.from(Path<[F.Period.indirectCost2, F.TrainingIndirectCost.rate]>)
  indirectCostRate2?: string;

  @name("IndirectCostFundsRequested2")
  @Mapping.from(
    Path<[F.Period.indirectCost2, F.TrainingIndirectCost.fundsRequested]>
  )
  indirectCostFundsRequested2?: string;

  @name("TotalIndirectCostsRequested")
  @Mapping.from(F.Period.indirectTotal)
  totalIndirectCostsRequested?: string;

  @name("TotalDirectAndIndirectCostsRequested")
  @Mapping.from(F.Period.total)
  totalDirectAndIndirectCostsRequested?: string;
}
