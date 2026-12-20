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
alias Transform = Mappings.Transforms.Transformation;
@nsDeclarations
enum Namespaces {
  sbir: "http://apply.grants.gov/forms/SBIR_STTR_Information_3_0-V3.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
}
@ns(Namespaces.sbir)
@name("SBIR_STTR_Information_3_0")
@Mapping.from(target, F.SbirSttrInformation)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/SBIR_STTR_Information_3_0-V3.0.xsd")
model SbirSttrInformation {
  @attribute
  @ns(Namespaces.sbir)
  @name("FormVersion")
  formVersion: "3.0";

  @name("Agency")
  @Mapping.from(target, F.Application.agency)
  agency: string;

  @name("OtherAgency")
  @Mapping.from(target, F.Application.otherAgency)
  @Mapping.when(F.Application.agency, Operator.equals, "Other")
  otherAgency?: string;

  @name("SBCControlID")
  @Mapping.from(target, F.SmallBusiness.sbcControlId)
  sbcControlId: string;

  @name("ProgramType")
  @Mapping.from(target, F.Program.type)
  programType: string;

  @name("ApplicationType")
  @Mapping.from(target, F.Application.applicationType)
  applicationType: string;

  @name("PhaseILetterofIntentNumber")
  @Mapping.from(target, F.Application.phaseILetterOfIntentNumber)
  phaseILetterOfIntentNumber?: string;

  @name("AgencyTopicSubtopic")
  @Mapping.from(target, F.Application.agencyTopicSubtopic)
  agencyTopicSubtopic?: string;

  @name("SmallBusinessEligibility")
  @Mapping.from(target, F.SmallBusiness.eligibilityCertification)
  @Mapping.transform(Transform.booleanToYesNo)
  eligibilityCertification: string;

  @name("NumberOfEmployees")
  @Mapping.from(target, F.SmallBusiness.anticipatedPersonnel)
  anticipatedPersonnel: integer;

  @name("VCOC")
  @Mapping.from(target, F.SmallBusiness.majorityVentureCapitalOwned)
  @Mapping.transform(Transform.booleanToYesNo)
  majorityVentureCapitalOwned: string;

  @name("FacultyStudentOwned")
  @Mapping.from(target, F.SmallBusiness.facultyOrStudentOwned)
  @Mapping.transform(Transform.booleanToYesNo)
  facultyOrStudentOwned: string;

  @name("SubcontractsIncluded")
  @Mapping.from(target, F.FederalSubcontracts.answer)
  @Mapping.transform(Transform.booleanToYesNo)
  federalSubcontractsIncluded: string;

  @name("SubcontractorNames")
  @Mapping.from(target, F.FederalSubcontracts.laboratoryOrAgencyNames)
  @Mapping.when(F.FederalSubcontracts.answer, Operator.equals, true)
  laboratoryOrAgencyNames?: string;

  @name("LocatedInHUBZone")
  @Mapping.from(target, F.SmallBusiness.hubZoneLocated)
  @Mapping.transform(Transform.booleanToYesNo)
  hubZoneLocated: string;

  @name("DomesticPerformance")
  @Mapping.from(target, F.DomesticResearch.answer)
  @Mapping.transform(Transform.booleanToYesNo)
  researchEntirelyInUnitedStates: string;

  @name("NonDomesticPerformanceExplanation")
  @Mapping.from(target, F.DomesticResearch.explanation)
  @Mapping.when(F.DomesticResearch.answer, Operator.equals, false)
  outsideUnitedStatesExplanation?: XSD.Att.AttachedFileDataType;

  @name("EquivalentProposalsSubmitted")
  @Mapping.from(target, F.EquivalentFederalWork.answer)
  @Mapping.transform(Transform.booleanToYesNo)
  equivalentFederalWork: string;

  @name("EquivalentProposalRecipients")
  @Mapping.from(target, F.EquivalentFederalWork.agencies)
  @Mapping.when(F.EquivalentFederalWork.answer, Operator.equals, true)
  equivalentWorkAgencies?: string;

  @name("DisclosurePermission")
  @Mapping.from(target, F.Project.disclosurePermitted)
  @Mapping.transform(Transform.booleanToYesNo)
  disclosurePermitted: string;

  @name("TABARequest")
  @Mapping.from(target, F.Project.tabaFundsRequested)
  @Mapping.transform(Transform.booleanToYesNo)
  tabaFundsRequested: string;

  @name("CommercializationPlan")
  @Mapping.from(target, F.Application.commercializationPlan)
  commercializationPlan?: XSD.Att.AttachedFileDataType;

  @name("SBIR_PhaseIIAwardsReceived")
  @Mapping.from(target, F.Program.phaseIIAwardsReceived)
  @Mapping.when(F.Program.type, Operator.in, #["SBIR", "Both"])
  @Mapping.transform(Transform.booleanToYesNo)
  phaseIIAwardsReceived?: string;

  @name("SBIR_CommercializationHistory")
  @Mapping.from(target, F.Program.commercializationHistory)
  @Mapping.when(F.Program.phaseIIAwardsReceived, Operator.equals, true)
  @Mapping.when(F.Program.type, Operator.in, #["SBIR", "Both"])
  commercializationHistory?: XSD.Att.AttachedFileDataType;

  @name("SBIR_PDPIPrimarilyEmployed")
  @Mapping.from(target, F.Program.principalInvestigatorPrimaryEmployment)
  @Mapping.when(F.Program.type, Operator.in, #["SBIR", "Both"])
  @Mapping.transform(Transform.booleanToYesNo)
  principalInvestigatorPrimaryEmployment?: string;

  @name("STTR_PDPICommitment")
  @Mapping.from(target, F.Program.appointmentAndMinimumEffortCertified)
  @Mapping.when(F.Program.type, Operator.in, #["STTR", "Both"])
  @Mapping.transform(Transform.booleanToYesNo)
  appointmentAndMinimumEffortCertified?: string;

  @name("STTR_JointPerformancePercentage")
  @Mapping.from(
    target,
    F.Program.smallBusinessAndInstitutionWorkSharesCertified
  )
  @Mapping.when(F.Program.type, Operator.in, #["STTR", "Both"])
  @Mapping.transform(Transform.booleanToYesNo)
  smallBusinessAndInstitutionWorkSharesCertified?: string;

  @name("SAMUEI")
  @Mapping.from(target, F.Program.researchPartnerUei)
  @Mapping.when(F.Program.type, Operator.in, #["STTR", "Both"])
  researchPartnerUei?: string;
}
