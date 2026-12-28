import "#mapping/transforms.tsp";
import "#xsd/attachments.tsp";
import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";
import "#mapping/targets.tsp";
import "./form.tsp";
using TypeSpec.Xml;
using SimplerForms;
namespace XSD.Phs398CoverPageSupplement;
alias Cover = Forms.Phs398CoverPageSupplement;
alias Form = Cover.PhsCoverSupplementForm;
alias Transform = Mappings.Transforms.Transformation;
alias target = Mappings.Target.grantsGovXml;
@nsDeclarations
enum Namespaces {
  N0: "http://apply.grants.gov/forms/PHS398_CoverPageSupplement_5_0-V5.0",
  N1: "http://apply.grants.gov/system/Attachments-V1.0",
  N2: "http://apply.grants.gov/system/Global-V1.0",
  N3: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
}
model CoverAnimalUse {
  @ns(Namespaces.N0)
  @name("AnimalEuthanasiaIndicator")
  @Mapping.from(
    SimplerForms.Transform<
      Transform.booleanToYesNo,
      Cover.PhsCoverVertebrateAnimals.euthanized
    >
  )
  animalEuthanasiaIndicator?: string;

  @ns(Namespaces.N0)
  @name("AVMAConsistentIndicator")
  @Mapping.from(
    SimplerForms.Transform<
      Transform.booleanToYesNo,
      Cover.PhsCoverVertebrateAnimals.avmaConsistent
    >,
    When<Is<Cover.PhsCoverVertebrateAnimals.euthanized, "eq", true>>
  )
  avmaConsistentIndicator?: string;

  @ns(Namespaces.N0)
  @name("EuthanasiaMethodDescription")
  @Mapping.from(
    Cover.PhsCoverVertebrateAnimals.methodAndScientificJustification,
    When<And<[
      Is<Cover.PhsCoverVertebrateAnimals.avmaConsistent, "eq", false>,
      Is<Cover.PhsCoverVertebrateAnimals.euthanized, "eq", true>
    ]>>
  )
  euthanasiaMethodDescription?: string;
}

model IncomePeriod {
  @ns(Namespaces.N0)
  @name("BudgetPeriod")
  @Mapping.from(Cover.PhsCoverProgramIncomePeriodsItem.budgetPeriod)
  budgetPeriod: integer;

  @ns(Namespaces.N0)
  @name("AnticipatedAmount")
  @Mapping.from(Cover.PhsCoverProgramIncomePeriodsItem.anticipatedAmount)
  anticipatedAmount: float64;

  @ns(Namespaces.N0)
  @name("Source")
  @Mapping.from(Cover.PhsCoverProgramIncomePeriodsItem.sources)
  source: string;
}

model StemCells {
  @ns(Namespaces.N0)
  @name("isHumanStemCellsInvolved")
  @Mapping.from(
    SimplerForms.Transform<Transform.booleanToYesNo, Form.humanStemCells>
  )
  isHumanStemCellsInvolved: string;

  @ns(Namespaces.N0)
  @name("StemCellsIndicator")
  @Mapping.from(
    SimplerForms.Transform<
      Transform.booleanToYesNo,
      Form.registryNumberUnavailable
    >,
    When<Is<Form.humanStemCells, "eq", true>>
  )
  stemCellsIndicator?: string;

  @ns(Namespaces.N0)
  @name("CellLines")
  @Mapping.from(
    Form.registryNumbers,
    When<And<[
      Is<Form.humanStemCells, "eq", true>,
      Not<Is<Form.registryNumberUnavailable, "eq", true>>
    ]>>
  )
  @maxItems(200)
  cellLines?: string[];
}

model AssuranceFile {
  @Mapping.from(
    Path<[
      Form.humanFetalTissue,
      Cover.PhsCoverHumanFetalTissue.complianceAssurance
    ]>,
    When<Is<
      Path<[Form.humanFetalTissue, Cover.PhsCoverHumanFetalTissue.involved]>,
      "eq",
      true
    >>
  )
  @ns(Namespaces.N0)
  @name("attFile")
  attFile: XSD.Att.AttachedFileDataType;
}

model ConsentFile {
  @Mapping.from(
    Path<[
      Form.humanFetalTissue,
      Cover.PhsCoverHumanFetalTissue.sampleIrbConsentForm
    ]>,
    When<Is<
      Path<[Form.humanFetalTissue, Cover.PhsCoverHumanFetalTissue.involved]>,
      "eq",
      true
    >>
  )
  @ns(Namespaces.N0)
  @name("attFile")
  attFile: XSD.Att.AttachedFileDataType;
}

model FormerInvestigatorName {
  @ns(Namespaces.N3)
  @name("PrefixName")
  @Mapping.from(Cover.PhsCoverChangesFormerInvestigator.prefix)
  prefixName?: string;

  @ns(Namespaces.N3)
  @name("FirstName")
  @Mapping.from(Cover.PhsCoverChangesFormerInvestigator.firstName)
  firstName: string;

  @ns(Namespaces.N3)
  @name("MiddleName")
  @Mapping.from(Cover.PhsCoverChangesFormerInvestigator.middleName)
  middleName?: string;

  @ns(Namespaces.N3)
  @name("LastName")
  @Mapping.from(Cover.PhsCoverChangesFormerInvestigator.lastName)
  lastName: string;

  @ns(Namespaces.N3)
  @name("SuffixName")
  @Mapping.from(Cover.PhsCoverChangesFormerInvestigator.suffix)
  suffixName?: string;
}

@name("PHS398_CoverPageSupplement_5_0")
@ns(Namespaces.N0)
@Mapping.for(target, Cover.PhsCoverSupplementForm)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/PHS398_CoverPageSupplement_5_0-V5.0.xsd")
model CoverPageSupplement {
  @attribute
  @ns(Namespaces.N0)
  @name("FormVersion")
  fixedVersion: "5.0";

  @ns(Namespaces.N0)
  @name("VertebrateAnimals")
  @Mapping.from(
    Form.vertebrateAnimals,
    When<Is<Form.vertebrateAnimalsUsed, "eq", true>>
  )
  vertebrateAnimals?: CoverAnimalUse;

  @ns(Namespaces.N0)
  @name("ProgramIncome")
  @Mapping.from(
    SimplerForms.Transform<Transform.booleanToYesNo, Form.incomeAnticipated>
  )
  programIncome: string;

  @ns(Namespaces.N0)
  @name("IncomeBudgetPeriod")
  @Mapping.from(Form.periods, When<Is<Form.incomeAnticipated, "eq", true>>)
  @maxItems(10)
  incomeBudgetPeriod?: IncomePeriod[];

  @ns(Namespaces.N0)
  @name("StemCells")
  stemCells: StemCells;

  @ns(Namespaces.N0)
  @name("isHumanFetalTissueInvolved")
  @Mapping.from(
    SimplerForms.Transform<
      Transform.booleanToYesNo,
      Path<[Form.humanFetalTissue, Cover.PhsCoverHumanFetalTissue.involved]>
    >
  )
  isHumanFetalTissueInvolved: string;

  @ns(Namespaces.N0)
  @name("ComplianceAssurance")
  complianceAssurance?: AssuranceFile;

  @ns(Namespaces.N0)
  @name("HFTIRBConsentForm")
  hftIrbConsentForm?: ConsentFile;

  @ns(Namespaces.N0)
  @name("IsInventionsAndPatents")
  @Mapping.from(
    SimplerForms.Transform<
      Transform.booleanToYesNo,
      Path<[
        Form.inventionsAndPatents,
        Cover.PhsCoverInventionsAndPatents.inventionsAndPatents
      ]>
    >,
    When<Cover.InventionsApply>
  )
  isInventionsAndPatents?: string;

  @ns(Namespaces.N0)
  @name("IsPreviouslyReported")
  @Mapping.from(
    SimplerForms.Transform<
      Transform.booleanToYesNo,
      Path<[
        Form.inventionsAndPatents,
        Cover.PhsCoverInventionsAndPatents.previouslyReported
      ]>
    >,
    When<And<[
      Cover.InventionsApply,
      Is<
        Path<[
          Form.inventionsAndPatents,
          Cover.PhsCoverInventionsAndPatents.inventionsAndPatents
        ]>,
        "eq",
        true
      >
    ]>>
  )
  isPreviouslyReported?: string;

  @ns(Namespaces.N0)
  @name("IsChangeOfPDPI")
  @Mapping.from(
    SimplerForms.Transform<
      Transform.booleanToYesNo,
      Path<[Form.changes, Cover.PhsCoverChanges.investigatorChanged]>
    >,
    When<Cover.ChangesApply>
  )
  isChangeOfPDPI?: string;

  @ns(Namespaces.N0)
  @name("FormerPD_Name")
  @Mapping.from(
    Path<[Form.changes, Cover.PhsCoverChanges.formerInvestigator]>,
    When<And<[
      Cover.ChangesApply,
      Is<
        Path<[Form.changes, Cover.PhsCoverChanges.investigatorChanged]>,
        "eq",
        true
      >
    ]>>
  )
  formerPD_Name?: FormerInvestigatorName;

  @ns(Namespaces.N0)
  @name("IsChangeOfInstitution")
  @Mapping.from(
    SimplerForms.Transform<
      Transform.booleanToYesNo,
      Path<[Form.changes, Cover.PhsCoverChanges.recipientChanged]>
    >,
    When<Cover.ChangesApply>
  )
  isChangeOfInstitution?: string;

  @ns(Namespaces.N0)
  @name("FormerInstitutionName")
  @Mapping.from(
    Path<[Form.changes, Cover.PhsCoverChanges.formerOrganization]>,
    When<And<[
      Cover.ChangesApply,
      Is<
        Path<[Form.changes, Cover.PhsCoverChanges.recipientChanged]>,
        "eq",
        true
      >
    ]>>
  )
  formerInstitutionName?: string;
}
