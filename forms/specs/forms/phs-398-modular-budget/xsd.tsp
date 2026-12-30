// XML follows the declared sequence in PHS398_ModularBudget_1_2-V1.2.xsd.
import "./form.tsp";
import "@typespec/xml";
import "form-library-xml";
import "#mapping/targets.tsp";
import "#xsd/attachments.tsp";

using TypeSpec.Xml;
using SimplerForms;
namespace XSD.Phs398ModularBudget;

alias Source = Forms.Phs398ModularBudget;
alias Form = Source.Phs398ModularBudget;
alias File = XSD.Att.AttachedFileDataType;

alias grantsGovXml = Mappings.Target.grantsGovXml;

@nsDeclarations
enum Namespaces {
  budget: "http://apply.grants.gov/forms/PHS398_ModularBudget_1_2-V1.2",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
}

// =============================================================================
// ROOT ELEMENT
// =============================================================================

@ns(Namespaces.budget)
@name("PHS398_ModularBudget_1_2")
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/PHS398_ModularBudget_1_2-V1.2.xsd")
@Mapping.for(grantsGovXml, Form)
model Root {
  @name("Periods")
  @Mapping.from(Form.periods)
  @maxItems(5)
  periods?: Period[];

  @name("CummulativeBudgetInfo")
  cumulativeBudgetInfo: CumulativeBudgetInfo;

  @name("FormVersion")
  @attribute
  formVersion: "1.2";
}

// =============================================================================
// PROJECT TOTALS AND JUSTIFICATIONS
// =============================================================================

@ns(Namespaces.budget)
model CumulativeBudgetInfo {
  @name("EntirePeriodTotalCost")
  @Mapping.from(Form.totals)
  entirePeriodTotalCost: EntirePeriodTotalCost;

  @name("BudgetJustifications")
  budgetJustifications?: BudgetJustifications;
}

@ns(Namespaces.budget)
model BudgetJustifications {
  @name("PersonnelJustification")
  personnelJustification?: {
    @ns(Namespaces.budget)
    @name("attFile")
    @Mapping.from(Path<[Form.justifications, Source.Justifications.personnel]>)
    file: File;
  };

  @name("ConsortiumJustification")
  consortiumJustification?: {
    @ns(Namespaces.budget)
    @name("attFile")
    @Mapping.from(Path<[Form.justifications, Source.Justifications.consortium]>)
    file: File;
  };

  @name("AdditionalNarrativeJustification")
  additionalNarrativeJustification?: {
    @ns(Namespaces.budget)
    @name("attFile")
    @Mapping.from(
      Path<[Form.justifications, Source.Justifications.additionalNarrative]>
    )
    file: File;
  };
}

@ns(Namespaces.budget)
model EntirePeriodTotalCost {
  @name("CumulativeDirectCostLessConsortiumFandA")
  @Mapping.from(Source.CumulativeTotals.directCostsLessConsortiumIndirect)
  cumulativeDirectCostLessConsortiumFandA: string;

  @name("CumulativeConsortiumFandA")
  @Mapping.from(Source.CumulativeTotals.consortiumIndirect)
  cumulativeConsortiumFandA?: string;

  @name("CumulativeTotalFundsRequestedDirectCosts")
  @Mapping.from(Source.CumulativeTotals.direct)
  cumulativeTotalFundsRequestedDirectCosts: string;

  @name("CumulativeTotalFundsRequestedIndirectCost")
  @Mapping.from(Source.CumulativeTotals.indirect)
  cumulativeTotalFundsRequestedIndirectCost?: string;

  @name("CumulativeTotalFundsRequestedDirectIndirectCosts")
  @Mapping.from(Source.CumulativeTotals.total)
  cumulativeTotalFundsRequestedDirectIndirectCosts: string;
}

// =============================================================================
// BUDGET PERIOD
// =============================================================================

@ns(Namespaces.budget)
model Period {
  @name("BudgetPeriodStartDate")
  @Mapping.from(Source.BudgetPeriod.startDate)
  budgetPeriodStartDate?: string;

  @name("BudgetPeriodEndDate")
  @Mapping.from(Source.BudgetPeriod.endDate)
  budgetPeriodEndDate?: string;

  @name("DirectCost")
  directCost: DirectCost;

  @name("IndirectCost")
  indirectCost?: IndirectCost;

  @name("TotalFundsRequestedDirectIndirectCosts")
  @Mapping.from(
    Path<[Source.BudgetPeriod.totals, Questions.Types.BudgetTotals.total]>
  )
  totalFundsRequestedDirectIndirectCosts: string;
}

@ns(Namespaces.budget)
model IndirectCost {
  @name("IndirectCostItems")
  @Mapping.from(Source.BudgetPeriod.indirectCosts)
  @maxItems(4)
  indirectCostItems?: IndirectCostItem[];

  @name("CognizantFederalAgency")
  @Mapping.from(Source.BudgetPeriod.cognizantAgency)
  cognizantFederalAgency?: string;

  @name("IndirectCostAgreementDate")
  @Mapping.from(Source.BudgetPeriod.agreementDate)
  indirectCostAgreementDate?: string;

  @name("TotalFundsRequestedIndirectCost")
  @Mapping.from(
    Path<[Source.BudgetPeriod.totals, Questions.Types.BudgetTotals.indirect]>
  )
  totalFundsRequestedIndirectCost?: string;
}

@ns(Namespaces.budget)
model IndirectCostItem {
  @name("IndirectCostTypeDescription")
  @Mapping.from(Questions.Types.IndirectCost.type)
  indirectCostTypeDescription?: string;

  @name("IndirectCostRate")
  @Mapping.from(Questions.Types.IndirectCost.rate)
  indirectCostRate?: string;

  @name("IndirectCostBase")
  @Mapping.from(Questions.Types.IndirectCost.base)
  indirectCostBase?: string;

  @name("IndirectCostFundsRequested")
  @Mapping.from(Questions.Types.IndirectCost.fundsRequested)
  indirectCostFundsRequested?: string;
}

@ns(Namespaces.budget)
model DirectCost {
  @name("DirectCostLessConsortiumFandA")
  @Mapping.from(Source.BudgetPeriod.directCostsLessConsortiumIndirect)
  directCostLessConsortiumFandA: string;

  @name("ConsortiumFandA")
  @Mapping.from(Source.BudgetPeriod.consortiumIndirect)
  consortiumFandA?: string;

  @name("TotalFundsRequestedDirectCosts")
  @Mapping.from(
    Path<[Source.BudgetPeriod.totals, Questions.Types.BudgetTotals.direct]>
  )
  totalFundsRequestedDirectCosts: string;
}
