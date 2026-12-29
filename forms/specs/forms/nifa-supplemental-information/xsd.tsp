import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/attachments.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** NIFA_Supplemental_Info_1_3-V1.3.xsd */
namespace XSD.NIFASupplementalInfo13;

alias xml = Mappings.Target.grantsGovXml;
alias yesNo = Mappings.Transforms.Transformation.booleanToYesNo;
alias F = Forms.NIFASupplementalInfo;

@nsDeclarations
enum Namespaces {
  NIFA_Supplemental_Info_1_3: "http://apply.grants.gov/forms/NIFA_Supplemental_Info_1_3-V1.3",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
}

@Mapping.for(xml, F.NIFASupplementalInfo)
@name("NIFA_Supplemental_Info_1_3")
@ns(Namespaces.NIFA_Supplemental_Info_1_3)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/NIFA_Supplemental_Info_1_3-V1.3.xsd")
model Root {
  @name("FundingOpportunity")
  fundingOpportunity: FundingOpportunity;

  @name("ProgramGroup")
  programGroup: ProgramGroup;

  @Mapping.from(Path<[F.NIFASupplementalInfo.applicant, F.NIFAApplicant.type]>)
  @name("ApplicantTypeCode")
  applicantTypeCode: string;

  @Mapping.from(
    Path<[F.NIFASupplementalInfo.applicant, F.NIFAApplicant.additionalType]>
  )
  @name("AdditionalApplicantTypes")
  additionalApplicantTypes?: string;

  @Mapping.from(
    F.NIFASupplementalInfo.applicant,
    When<Answered<Path<[
      F.NIFASupplementalInfo.applicant,
      F.NIFAApplicant.supplementalTypes
    ]>>>
  )
  @name("SupplementalApplicantType")
  supplementalApplicantType?: SupplementalApplicantType;

  @name("ASAP_Recipient_Info")
  asapRecipientInfo: ASAPRecipientInfo;

  @Mapping.from(F.NIFASupplementalInfo.keywords)
  @name("KeyWords")
  keyWords: string;

  @Mapping.from(Transform<yesNo, F.NIFASupplementalInfo.researchOfConcern>)
  @name("ResearchofConcern")
  researchofConcern: string;

  @name("ConflictofInterestList")
  conflictofInterestList?: ConflictofInterestList;

  @attribute @name("FormVersion") formVersion: "1.3";
}

@ns(Namespaces.NIFA_Supplemental_Info_1_3)
model FundingOpportunity {
  @Mapping.from(
    Path<[F.NIFASupplementalInfo.opportunity, F.NIFAOpportunity.title]>
  )
  @name("FundingOpportunityTitle")
  fundingOpportunityTitle: string;

  @Mapping.from(
    Path<[F.NIFASupplementalInfo.opportunity, F.NIFAOpportunity.number]>
  )
  @name("FundingOpportunityNumber")
  fundingOpportunityNumber: string;
}

@ns(Namespaces.NIFA_Supplemental_Info_1_3)
model ProgramGroup {
  @Mapping.from(
    Path<[F.NIFASupplementalInfo.opportunity, F.NIFAOpportunity.programName]>
  )
  @name("ProgramCodeName")
  programCodeName: string;

  @Mapping.from(
    Path<[F.NIFASupplementalInfo.opportunity, F.NIFAOpportunity.programCode]>
  )
  @name("ProgramCode")
  programCode: string;
}

@ns(Namespaces.NIFA_Supplemental_Info_1_3)
model SupplementalApplicantType {
  @Mapping.from(
    "Y: Yes",
    When<Is<
      "Alaska Native-Serving Institution",
      "in",
      F.NIFAApplicant.supplementalTypes
    >>
  )
  @name("AlaskaNativeServingInstitution")
  alaskaNativeServingInstitution?: string;

  @Mapping.from(
    "Y: Yes",
    When<Is<
      "Cooperative Extension Service",
      "in",
      F.NIFAApplicant.supplementalTypes
    >>
  )
  @name("CooperativeExtensionService")
  cooperativeExtensionService?: string;

  @Mapping.from(
    "Y: Yes",
    When<Is<
      "Hispanic-Serving Institution",
      "in",
      F.NIFAApplicant.supplementalTypes
    >>
  )
  @name("HispanicServingInstitution")
  hispanicServingInstitution?: string;

  @Mapping.from(
    "Y: Yes",
    When<Is<
      "Historically Black College or University (other than 1890)",
      "in",
      F.NIFAApplicant.supplementalTypes
    >>
  )
  @name("HistoricallyBlackCollegeorUniversity")
  historicallyBlackCollegeorUniversity?: string;

  @Mapping.from(
    "Y: Yes",
    When<Is<
      "Minority-Serving Institution",
      "in",
      F.NIFAApplicant.supplementalTypes
    >>
  )
  @name("MinorityServingInstitution")
  minorityServingInstitution?: string;

  @Mapping.from(
    "Y: Yes",
    When<Is<
      "Native Hawaiian-Serving Institution",
      "in",
      F.NIFAApplicant.supplementalTypes
    >>
  )
  @name("NativeHawaiianServingInstitution")
  nativeHawaiianServingInstitution?: string;

  @Mapping.from(
    "Y: Yes",
    When<Is<
      "Public Nonprofit Junior or Community College",
      "in",
      F.NIFAApplicant.supplementalTypes
    >>
  )
  @name("PublicNonprofitJuniororCommunityCollege")
  publicNonprofitJuniororCommunityCollege?: string;

  @Mapping.from(
    "Y: Yes",
    When<Is<"Public Secondary School", "in", F.NIFAApplicant.supplementalTypes>>
  )
  @name("PublicSecondarySchool")
  publicSecondarySchool?: string;

  @Mapping.from(
    "Y: Yes",
    When<Is<"School of Forestry", "in", F.NIFAApplicant.supplementalTypes>>
  )
  @name("SchoolofForestry")
  schoolofForestry?: string;

  @Mapping.from(
    "Y: Yes",
    When<Is<
      "State Agricultural Experiment Station",
      "in",
      F.NIFAApplicant.supplementalTypes
    >>
  )
  @name("StateAgriculturalExperimentStation")
  stateAgriculturalExperimentStation?: string;

  @Mapping.from(
    "Y: Yes",
    When<Is<
      "Tribal College (other than 1994)",
      "in",
      F.NIFAApplicant.supplementalTypes
    >>
  )
  @name("TribalCollege")
  tribalCollege?: string;

  @Mapping.from(
    "Y: Yes",
    When<Is<
      "Veterinary School or College",
      "in",
      F.NIFAApplicant.supplementalTypes
    >>
  )
  @name("VeterinarySchoolorCollege")
  veterinarySchoolorCollege?: string;
}

@ns(Namespaces.NIFA_Supplemental_Info_1_3)
model ASAPRecipientInfo {
  @Mapping.from(
    Transform<
      yesNo,
      Path<[F.NIFASupplementalInfo.applicant, F.NIFAApplicant.hasAsapId]>
    >
  )
  @name("ASAPID")
  asapId: string;

  @Mapping.from(
    Path<[F.NIFASupplementalInfo.applicant, F.NIFAApplicant.asapRecipientId]>
  )
  @name("RecipientID")
  recipientId?: string;
}

@ns(Namespaces.NIFA_Supplemental_Info_1_3)
model ConflictofInterestList {
  @Mapping.from(F.NIFASupplementalInfo.conflictOfInterestList)
  @name("AttachedFile")
  attachedFile?: XSD.Att.AttachedFileDataType;
}
