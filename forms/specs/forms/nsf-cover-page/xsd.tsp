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

@name("NSF_CoverPage_2_3")
@ns(Namespaces.NSF_CoverPage_2_3)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/NSF_CoverPage_2_3-V2.3.xsd")
@Mapping.from(xml, F.NSFCoverPage)
model Root {
  @Mapping.from(xml, F.NSFOpportunity.number)
  @name("FundingOpportunityNumber")
  fundingOpportunityNumber: string;

  @Mapping.from(xml, F.NSFOpportunity.closingDate)
  @name("DueDate")
  dueDate: plainDate;

  @Mapping.from(xml, F.NSFCoverPage.unit)
  @name("NSFUnitConsideration")
  nsfUnitConsideration: NSFUnitConsideration;

  // Write PIInfo even when empty: the XSD requires it, and its one answer is optional.
  @Mapping.required
  @name("PIInfo")
  piInfo: PIInfo;

  @Mapping.from(xml, F.NSFCoverPage.otherInformation)
  @name("OtherInfo")
  otherInfo?: OtherInfo;

  @name("Single-CopyDocuments")
  singleCopyDocuments?: AttachmentGroup;

  @Mapping.from(xml, F.NSFAttachments.dataManagementPlan)
  @name("Data-Management-Plan")
  dataManagementPlan?: XSD.Att.AttachedFileDataType;

  @Mapping.from(xml, F.NSFAttachments.mentoringPlan)
  @name("Mentoring-Plan")
  mentoringPlan?: XSD.Att.AttachedFileDataType;

  @Mapping.from(xml, F.NSFAttachments.goaliLetter)
  @name("GOALILetter")
  goaliLetter?: XSD.Att.AttachedFileDataType;

  @Mapping.from(xml, F.NSFAttachments.concurrenceEmail)
  @name("RAISEEmail")
  raiseEmail?: XSD.Att.AttachedFileDataType;

  // DAT 10-1: blank unless Potential Impacts on Tribal Nations is checked.
  @Mapping.when(F.NSFOtherInformation.tribalImpacts, Operator.equals, true)
  @Mapping.from(xml, F.NSFAttachments.tribalImpacts1)
  @name("PotentialImpacts1")
  potentialImpacts1?: XSD.Att.AttachedFileDataType;

  // DAT 10-2: blank unless Potential Impacts on Tribal Nations is checked.
  @Mapping.when(F.NSFOtherInformation.tribalImpacts, Operator.equals, true)
  @Mapping.from(xml, F.NSFAttachments.tribalImpacts2)
  @name("PotentialImpacts2")
  potentialImpacts2?: XSD.Att.AttachedFileDataType;

  @Mapping.from(xml, F.NSFCoverPage.proposalType)
  @name("FundingMechanism")
  fundingMechanism: string;

  @Mapping.from(xml, F.NSFCoverPage.aorNsfId)
  @name("NSFID")
  nsfId: string;

  @attribute @name("FormVersion") formVersion: "2.3";
}

@ns(Namespaces.NSF_CoverPage_2_3)
model NSFUnitConsideration {
  @Mapping.from(xml, F.NSFUnit.divisionCode)
  @name("DivisionCode")
  divisionCode: string;

  @Mapping.from(xml, F.NSFUnit.divisionName)
  @name("DivisionName")
  divisionName?: string;

  @Mapping.from(xml, F.NSFUnit.programCode)
  @name("ProgramCode")
  programCode: string;

  @Mapping.from(xml, F.NSFUnit.programName)
  @name("ProgramName")
  programName?: string;
}

@ns(Namespaces.NSF_CoverPage_2_3)
model PIInfo {
  @Mapping.from(xml, F.NSFCoverPage.currentOrPreviousPI)
  @Mapping.transform(yesNo)
  @name("isCurrentPI")
  isCurrentPI?: string;
}

@ns(Namespaces.NSF_CoverPage_2_3)
model OtherInfo {
  @Mapping.from(xml, F.NSFOtherInformation.beginningInvestigator)
  @Mapping.transform(yesNo)
  @name("isBeginInvestigator")
  isBeginInvestigator?: string;

  @Mapping.from(xml, F.NSFOtherInformation.lobbyingDisclosure)
  @Mapping.transform(yesNo)
  @name("isDisclosureLobbyingActivities")
  isDisclosureLobbyingActivities?: string;

  @Mapping.from(xml, F.NSFOtherInformation.accomplishmentBasedRenewal)
  @Mapping.transform(yesNo)
  @name("isAccomplishmentRenewal")
  isAccomplishmentRenewal?: string;

  @Mapping.from(xml, F.NSFOtherInformation.internationalBranchCampus)
  @Mapping.transform(yesNo)
  @name("isFundingInternationalBranch")
  isFundingInternationalBranch?: string;

  @Mapping.from(xml, F.NSFOtherInformation.foreignOrganization)
  @Mapping.transform(yesNo)
  @name("isFundingForeignOrganization")
  isFundingForeignOrganization?: string;

  @Mapping.from(xml, F.NSFOtherInformation.dualUseResearch)
  @Mapping.transform(yesNo)
  @name("isPotentialLifeSciences")
  isPotentialLifeSciences?: string;

  @Mapping.from(xml, F.NSFOtherInformation.offSiteResearch)
  @Mapping.transform(yesNo)
  @name("isOffSiteResearch")
  isOffSiteResearch?: string;

  @Mapping.from(xml, F.NSFOtherInformation.tribalImpacts)
  @Mapping.transform(yesNo)
  @name("potentialImpacts")
  potentialImpacts?: string;
}

@ns(Namespaces.att)
model AttachmentGroup {
  @Mapping.from(xml, F.NSFAttachments.singleCopyDocuments)
  @name("AttachedFile")
  @minItems(1)
  @maxItems(100)
  attachedFile: XSD.Att.AttachedFileDataType[];
}
