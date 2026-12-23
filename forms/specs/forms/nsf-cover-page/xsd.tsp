import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/attachments.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** NSF_CoverPage_2_3-V2.3.xsd */
namespace XSD.NSFCoverPage23;

alias xml = Mappings.Target.grantsGovXml;
alias yesNo = Mappings.Transforms.Transformation.booleanToYesNo;
alias F = Forms.NSFCoverPage;

@nsDeclarations
enum Namespaces {
  NSF_CoverPage_2_3: "http://apply.grants.gov/forms/NSF_CoverPage_2_3-V2.3",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
}

@Mapping.for(xml, F.NSFCoverPage)
@name("NSF_CoverPage_2_3")
@ns(Namespaces.NSF_CoverPage_2_3)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/NSF_CoverPage_2_3-V2.3.xsd")
model Root {
  @Mapping.from(Path<[F.NSFCoverPage.opportunity, F.NSFOpportunity.number]>)
  @name("FundingOpportunityNumber")
  fundingOpportunityNumber: string;

  @Mapping.from(
    Path<[F.NSFCoverPage.opportunity, F.NSFOpportunity.closingDate]>
  )
  @name("DueDate")
  dueDate: plainDate;

  @Mapping.from(F.NSFCoverPage.unit)
  @name("NSFUnitConsideration")
  nsfUnitConsideration: NSFUnitConsideration;

  @name("PIInfo")
  piInfo: PIInfo;

  @Mapping.from(F.NSFCoverPage.otherInformation)
  @name("OtherInfo")
  otherInfo?: OtherInfo;

  @name("Single-CopyDocuments")
  singleCopyDocuments?: AttachmentGroup;

  @Mapping.from(
    Path<[F.NSFCoverPage.attachments, F.NSFAttachments.dataManagementPlan]>
  )
  @name("Data-Management-Plan")
  dataManagementPlan?: XSD.Att.AttachedFileDataType;

  @Mapping.from(
    Path<[F.NSFCoverPage.attachments, F.NSFAttachments.mentoringPlan]>
  )
  @name("Mentoring-Plan")
  mentoringPlan?: XSD.Att.AttachedFileDataType;

  @Mapping.from(
    Path<[F.NSFCoverPage.attachments, F.NSFAttachments.goaliLetter]>
  )
  @name("GOALILetter")
  goaliLetter?: XSD.Att.AttachedFileDataType;

  @Mapping.from(
    Path<[F.NSFCoverPage.attachments, F.NSFAttachments.concurrenceEmail]>
  )
  @name("RAISEEmail")
  raiseEmail?: XSD.Att.AttachedFileDataType;

  // DAT 10-1: blank unless Potential Impacts on Tribal Nations is checked.
  @Mapping.from(
    Path<[F.NSFCoverPage.attachments, F.NSFAttachments.tribalImpacts1]>,
    When<Is<
      Path<[
        F.NSFCoverPage.otherInformation,
        F.NSFOtherInformation.tribalImpacts
      ]>,
      "eq",
      true
    >>
  )
  @name("PotentialImpacts1")
  potentialImpacts1?: XSD.Att.AttachedFileDataType;

  // DAT 10-2: blank unless Potential Impacts on Tribal Nations is checked.
  @Mapping.from(
    Path<[F.NSFCoverPage.attachments, F.NSFAttachments.tribalImpacts2]>,
    When<Is<
      Path<[
        F.NSFCoverPage.otherInformation,
        F.NSFOtherInformation.tribalImpacts
      ]>,
      "eq",
      true
    >>
  )
  @name("PotentialImpacts2")
  potentialImpacts2?: XSD.Att.AttachedFileDataType;

  @Mapping.from(F.NSFCoverPage.proposalType)
  @name("FundingMechanism")
  fundingMechanism: string;

  @Mapping.from(F.NSFCoverPage.aorNsfId)
  @name("NSFID")
  nsfId: string;

  @attribute @name("FormVersion") formVersion: "2.3";
}

@ns(Namespaces.NSF_CoverPage_2_3)
model NSFUnitConsideration {
  @Mapping.from(F.NSFUnit.divisionCode)
  @name("DivisionCode")
  divisionCode: string;

  @Mapping.from(F.NSFUnit.divisionName)
  @name("DivisionName")
  divisionName?: string;

  @Mapping.from(F.NSFUnit.programCode)
  @name("ProgramCode")
  programCode: string;

  @Mapping.from(F.NSFUnit.programName)
  @name("ProgramName")
  programName?: string;
}

@ns(Namespaces.NSF_CoverPage_2_3)
model PIInfo {
  // Write No for an unchecked box. The XSD requires PIInfo, and this is its only element.
  @Mapping.from(
    If<
      Answered<F.NSFCoverPage.currentOrPreviousPI>,
      Then = Transform<yesNo, F.NSFCoverPage.currentOrPreviousPI>,
      Else = "N: No"
    >
  )
  @name("isCurrentPI")
  isCurrentPI?: string;
}

@ns(Namespaces.NSF_CoverPage_2_3)
model OtherInfo {
  @Mapping.from(Transform<yesNo, F.NSFOtherInformation.beginningInvestigator>)
  @name("isBeginInvestigator")
  isBeginInvestigator?: string;

  @Mapping.from(Transform<yesNo, F.NSFOtherInformation.lobbyingDisclosure>)
  @name("isDisclosureLobbyingActivities")
  isDisclosureLobbyingActivities?: string;

  @Mapping.from(
    Transform<yesNo, F.NSFOtherInformation.accomplishmentBasedRenewal>
  )
  @name("isAccomplishmentRenewal")
  isAccomplishmentRenewal?: string;

  @Mapping.from(
    Transform<yesNo, F.NSFOtherInformation.internationalBranchCampus>
  )
  @name("isFundingInternationalBranch")
  isFundingInternationalBranch?: string;

  @Mapping.from(Transform<yesNo, F.NSFOtherInformation.foreignOrganization>)
  @name("isFundingForeignOrganization")
  isFundingForeignOrganization?: string;

  @Mapping.from(Transform<yesNo, F.NSFOtherInformation.dualUseResearch>)
  @name("isPotentialLifeSciences")
  isPotentialLifeSciences?: string;

  @Mapping.from(Transform<yesNo, F.NSFOtherInformation.offSiteResearch>)
  @name("isOffSiteResearch")
  isOffSiteResearch?: string;

  @Mapping.from(Transform<yesNo, F.NSFOtherInformation.tribalImpacts>)
  @name("potentialImpacts")
  potentialImpacts?: string;
}

@ns(Namespaces.att)
model AttachmentGroup {
  @Mapping.from(
    Path<[F.NSFCoverPage.attachments, F.NSFAttachments.singleCopyDocuments]>
  )
  @name("AttachedFile")
  @minItems(1)
  @maxItems(100)
  attachedFile: XSD.Att.AttachedFileDataType[];
}
