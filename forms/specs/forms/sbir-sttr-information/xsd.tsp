import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/attachments.tsp";

import "./form.tsp";

using SimplerForms;
using TypeSpec.Xml;
namespace XSD.SbirSttrInformation;
alias F = Forms.SbirSttrInformation;
alias target = Mappings.Target.grantsGovXml;
alias Transformation = Mappings.Transforms.Transformation;
@nsDeclarations
enum Namespaces {
  sbir: "http://apply.grants.gov/forms/SBIR_STTR_Information_3_0-V3.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
}
@ns(Namespaces.sbir)
@name("SBIR_STTR_Information_3_0")
@Mapping.for(target, F.SbirSttrInformation)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/SBIR_STTR_Information_3_0-V3.0.xsd")
model SbirSttrInformation {
  @attribute
  @ns(Namespaces.sbir)
  @name("FormVersion")
  formVersion: "3.0";

  @name("Agency")
  @Mapping.from(Path<[F.SbirSttrInformation.application, F.Application.agency]>)
  agency: string;

  @name("OtherAgency")
  @Mapping.from(
    Path<[F.SbirSttrInformation.application, F.Application.otherAgency]>,
    When<Is<
      Path<[F.SbirSttrInformation.application, F.Application.agency]>,
      "eq",
      "Other"
    >>
  )
  otherAgency?: string;

  @name("SBCControlID")
  @Mapping.from(
    Path<[F.SbirSttrInformation.smallBusiness, F.SmallBusiness.sbcControlId]>
  )
  sbcControlId: string;

  @name("ProgramType")
  @Mapping.from(Path<[F.SbirSttrInformation.program, F.Program.type]>)
  programType: string;

  @name("ApplicationType")
  @Mapping.from(
    Path<[F.SbirSttrInformation.application, F.Application.applicationType]>
  )
  applicationType: string;

  @name("PhaseILetterofIntentNumber")
  @Mapping.from(
    Path<[
      F.SbirSttrInformation.application,
      F.Application.phaseILetterOfIntentNumber
    ]>
  )
  phaseILetterOfIntentNumber?: string;

  @name("AgencyTopicSubtopic")
  @Mapping.from(
    Path<[F.SbirSttrInformation.application, F.Application.agencyTopicSubtopic]>
  )
  agencyTopicSubtopic?: string;

  @name("SmallBusinessEligibility")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SbirSttrInformation.smallBusiness,
        F.SmallBusiness.eligibilityCertification
      ]>
    >
  )
  eligibilityCertification: string;

  @name("NumberOfEmployees")
  @Mapping.from(
    Path<[
      F.SbirSttrInformation.smallBusiness,
      F.SmallBusiness.anticipatedPersonnel
    ]>
  )
  anticipatedPersonnel: integer;

  @name("VCOC")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SbirSttrInformation.smallBusiness,
        F.SmallBusiness.majorityVentureCapitalOwned
      ]>
    >
  )
  majorityVentureCapitalOwned: string;

  @name("FacultyStudentOwned")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SbirSttrInformation.smallBusiness,
        F.SmallBusiness.facultyOrStudentOwned
      ]>
    >
  )
  facultyOrStudentOwned: string;

  @name("SubcontractsIncluded")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SbirSttrInformation.project,
        F.Project.federalSubcontracts,
        F.FederalSubcontracts.answer
      ]>
    >
  )
  federalSubcontractsIncluded: string;

  @name("SubcontractorNames")
  @Mapping.from(
    Path<[
      F.SbirSttrInformation.project,
      F.Project.federalSubcontracts,
      F.FederalSubcontracts.laboratoryOrAgencyNames
    ]>,
    When<Is<
      Path<[
        F.SbirSttrInformation.project,
        F.Project.federalSubcontracts,
        F.FederalSubcontracts.answer
      ]>,
      "eq",
      true
    >>
  )
  laboratoryOrAgencyNames?: string;

  @name("LocatedInHUBZone")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SbirSttrInformation.smallBusiness,
        F.SmallBusiness.hubZoneLocated
      ]>
    >
  )
  hubZoneLocated: string;

  @name("DomesticPerformance")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SbirSttrInformation.project,
        F.Project.domesticResearch,
        F.DomesticResearch.answer
      ]>
    >
  )
  researchEntirelyInUnitedStates: string;

  @name("NonDomesticPerformanceExplanation")
  @Mapping.from(
    Path<[
      F.SbirSttrInformation.project,
      F.Project.domesticResearch,
      F.DomesticResearch.explanation
    ]>,
    When<Is<
      Path<[
        F.SbirSttrInformation.project,
        F.Project.domesticResearch,
        F.DomesticResearch.answer
      ]>,
      "eq",
      false
    >>
  )
  outsideUnitedStatesExplanation?: XSD.Att.AttachedFileDataType;

  @name("EquivalentProposalsSubmitted")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SbirSttrInformation.project,
        F.Project.equivalentFederalWork,
        F.EquivalentFederalWork.answer
      ]>
    >
  )
  equivalentFederalWork: string;

  @name("EquivalentProposalRecipients")
  @Mapping.from(
    Path<[
      F.SbirSttrInformation.project,
      F.Project.equivalentFederalWork,
      F.EquivalentFederalWork.agencies
    ]>,
    When<Is<
      Path<[
        F.SbirSttrInformation.project,
        F.Project.equivalentFederalWork,
        F.EquivalentFederalWork.answer
      ]>,
      "eq",
      true
    >>
  )
  equivalentWorkAgencies?: string;

  @name("DisclosurePermission")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[F.SbirSttrInformation.project, F.Project.disclosurePermitted]>
    >
  )
  disclosurePermitted: string;

  @name("TABARequest")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[F.SbirSttrInformation.project, F.Project.tabaFundsRequested]>
    >
  )
  tabaFundsRequested: string;

  @name("CommercializationPlan")
  @Mapping.from(
    Path<[
      F.SbirSttrInformation.application,
      F.Application.commercializationPlan
    ]>
  )
  commercializationPlan?: XSD.Att.AttachedFileDataType;

  @name("SBIR_PhaseIIAwardsReceived")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[F.SbirSttrInformation.program, F.Program.phaseIIAwardsReceived]>
    >,
    When<Is<
      Path<[F.SbirSttrInformation.program, F.Program.type]>,
      "in",
      ["SBIR", "Both"]
    >>
  )
  phaseIIAwardsReceived?: string;

  @name("SBIR_CommercializationHistory")
  @Mapping.from(
    Path<[F.SbirSttrInformation.program, F.Program.commercializationHistory]>,
    When<And<[
      Is<
        Path<[F.SbirSttrInformation.program, F.Program.phaseIIAwardsReceived]>,
        "eq",
        true
      >,
      Is<
        Path<[F.SbirSttrInformation.program, F.Program.type]>,
        "in",
        ["SBIR", "Both"]
      >
    ]>>
  )
  commercializationHistory?: XSD.Att.AttachedFileDataType;

  @name("SBIR_PDPIPrimarilyEmployed")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SbirSttrInformation.program,
        F.Program.principalInvestigatorPrimaryEmployment
      ]>
    >,
    When<Is<
      Path<[F.SbirSttrInformation.program, F.Program.type]>,
      "in",
      ["SBIR", "Both"]
    >>
  )
  principalInvestigatorPrimaryEmployment?: string;

  @name("STTR_PDPICommitment")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SbirSttrInformation.program,
        F.Program.appointmentAndMinimumEffortCertified
      ]>
    >,
    When<Is<
      Path<[F.SbirSttrInformation.program, F.Program.type]>,
      "in",
      ["STTR", "Both"]
    >>
  )
  appointmentAndMinimumEffortCertified?: string;

  @name("STTR_JointPerformancePercentage")
  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SbirSttrInformation.program,
        F.Program.smallBusinessAndInstitutionWorkSharesCertified
      ]>
    >,
    When<Is<
      Path<[F.SbirSttrInformation.program, F.Program.type]>,
      "in",
      ["STTR", "Both"]
    >>
  )
  smallBusinessAndInstitutionWorkSharesCertified?: string;

  @name("SAMUEI")
  @Mapping.from(
    Path<[F.SbirSttrInformation.program, F.Program.researchPartnerUei]>,
    When<Is<
      Path<[F.SbirSttrInformation.program, F.Program.type]>,
      "in",
      ["STTR", "Both"]
    >>
  )
  researchPartnerUei?: string;
}
