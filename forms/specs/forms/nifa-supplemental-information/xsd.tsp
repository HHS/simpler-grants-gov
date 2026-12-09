import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/attachments.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** NIFA_Supplemental_Info_1_2-V1.2.xsd */
namespace XSD.NIFASupplementalInfo12;

alias xml = Mappings.Target.grantsGovXml;
alias yesNo = Mappings.Transforms.Transformation.booleanToYesNo;
alias F = Forms.NIFASupplementalInfo;

@nsDeclarations
enum Namespaces {
  NIFA_Supplemental_Info_1_2: "http://apply.grants.gov/forms/NIFA_Supplemental_Info_1_2-V1.2",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
}

@name("NIFA_Supplemental_Info_1_2")
@ns(Namespaces.NIFA_Supplemental_Info_1_2)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/NIFA_Supplemental_Info_1_2-V1.2.xsd")
@Mapping.from(xml, F.NIFASupplementalInfo)
model Root {
  @name("FundingOpportunity")
  fundingOpportunity: FundingOpportunity;

  @name("ProgramGroup")
  programGroup: ProgramGroup;

  @Mapping.from(xml, F.NIFAApplicant.type)
  @name("ApplicantTypeCode")
  applicantTypeCode: string;

  @Mapping.from(xml, F.NIFAApplicant.additionalType)
  @name("AdditionalApplicantTypes")
  additionalApplicantTypes?: string;

  @Mapping.from(xml, F.NIFAApplicant.supplementalTypes)
  @name("SupplementalApplicantType")
  supplementalApplicantType?: SupplementalApplicantType;

  @name("ASAP_Recipient_Info")
  asapRecipientInfo: ASAPRecipientInfo;

  @Mapping.from(xml, F.NIFASupplementalInfo.keywords)
  @name("KeyWords")
  keyWords: string;

  @name("ConflictofInterestList")
  conflictofInterestList?: ConflictofInterestList;

  @attribute @name("FormVersion") formVersion: "1.2";
}

@ns(Namespaces.NIFA_Supplemental_Info_1_2)
model FundingOpportunity {
  @Mapping.from(xml, F.NIFAOpportunity.title)
  @name("FundingOpportunityTitle")
  fundingOpportunityTitle: string;

  @Mapping.from(xml, F.NIFAOpportunity.number)
  @name("FundingOpportunityNumber")
  fundingOpportunityNumber: string;
}

@ns(Namespaces.NIFA_Supplemental_Info_1_2)
model ProgramGroup {
  @Mapping.from(xml, F.NIFAOpportunity.programName)
  @name("ProgramCodeName")
  programCodeName: string;

  @Mapping.from(xml, F.NIFAOpportunity.programCode)
  @name("ProgramCode")
  programCode: string;
}

@ns(Namespaces.NIFA_Supplemental_Info_1_2)
model SupplementalApplicantType {
  @Mapping.from(xml, F.NIFASupplementalApplicantTypes.alaskaNativeServing)
  @Mapping.transform(yesNo)
  @name("AlaskaNativeServingInstitution")
  alaskaNativeServingInstitution?: string;

  @Mapping.from(
    xml,
    F.NIFASupplementalApplicantTypes.cooperativeExtensionService
  )
  @Mapping.transform(yesNo)
  @name("CooperativeExtensionService")
  cooperativeExtensionService?: string;

  @Mapping.from(xml, F.NIFASupplementalApplicantTypes.hispanicServing)
  @Mapping.transform(yesNo)
  @name("HispanicServingInstitution")
  hispanicServingInstitution?: string;

  @Mapping.from(xml, F.NIFASupplementalApplicantTypes.historicallyBlack)
  @Mapping.transform(yesNo)
  @name("HistoricallyBlackCollegeorUniversity")
  historicallyBlackCollegeorUniversity?: string;

  @Mapping.from(xml, F.NIFASupplementalApplicantTypes.minorityServing)
  @Mapping.transform(yesNo)
  @name("MinorityServingInstitution")
  minorityServingInstitution?: string;

  @Mapping.from(xml, F.NIFASupplementalApplicantTypes.nativeHawaiianServing)
  @Mapping.transform(yesNo)
  @name("NativeHawaiianServingInstitution")
  nativeHawaiianServingInstitution?: string;

  @Mapping.from(xml, F.NIFASupplementalApplicantTypes.communityCollege)
  @Mapping.transform(yesNo)
  @name("PublicNonprofitJuniororCommunityCollege")
  publicNonprofitJuniororCommunityCollege?: string;

  @Mapping.from(xml, F.NIFASupplementalApplicantTypes.publicSecondarySchool)
  @Mapping.transform(yesNo)
  @name("PublicSecondarySchool")
  publicSecondarySchool?: string;

  @Mapping.from(xml, F.NIFASupplementalApplicantTypes.schoolOfForestry)
  @Mapping.transform(yesNo)
  @name("SchoolofForestry")
  schoolofForestry?: string;

  @Mapping.from(
    xml,
    F.NIFASupplementalApplicantTypes.agriculturalExperimentStation
  )
  @Mapping.transform(yesNo)
  @name("StateAgriculturalExperimentStation")
  stateAgriculturalExperimentStation?: string;

  @Mapping.from(xml, F.NIFASupplementalApplicantTypes.tribalCollege)
  @Mapping.transform(yesNo)
  @name("TribalCollege")
  tribalCollege?: string;

  @Mapping.from(xml, F.NIFASupplementalApplicantTypes.veterinarySchool)
  @Mapping.transform(yesNo)
  @name("VeterinarySchoolorCollege")
  veterinarySchoolorCollege?: string;
}

@ns(Namespaces.NIFA_Supplemental_Info_1_2)
model ASAPRecipientInfo {
  @Mapping.from(xml, F.NIFAApplicant.hasAsapId)
  @Mapping.transform(yesNo)
  @name("ASAPID")
  asapId: string;

  @Mapping.from(xml, F.NIFAApplicant.asapRecipientId)
  @name("RecipientID")
  recipientId?: string;
}

@ns(Namespaces.NIFA_Supplemental_Info_1_2)
model ConflictofInterestList {
  @Mapping.from(xml, F.NIFASupplementalInfo.conflictOfInterestList)
  @name("AttachedFile")
  attachedFile?: XSD.Att.AttachedFileDataType;
}
