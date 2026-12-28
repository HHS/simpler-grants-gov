import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/attachments.tsp";
import "#xsd/global-library.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** RR_SF424_5_0-V5.0.xsd */
namespace XSD.SF424Research50;

alias xml = Mappings.Target.grantsGovXml;
alias F = Forms.SF424Research;
alias Certification = Questions.Certifications.Certification;
alias Contact = Forms.SF424Research.ResearchContact;
alias ContactPerson = Forms.SF424Research.ResearchContactPerson;
alias PersonOrganization = Forms.SF424Research.ResearchPersonOrganization;
alias yesNo = Mappings.Transforms.Transformation.booleanToYesNo;

// The XSD's code for each revision type the form stores. The Multi-Project Cover uses it too.
const revisionCodes = #{
  `A. Increase Award`: "A",
  `B. Decrease Award`: "B",
  `C. Increase Duration`: "C",
  `D. Decrease Duration`: "D",
  `E. Other`: "E",
  `A. Increase Award and C. Increase Duration`: "AC",
  `A. Increase Award and D. Decrease Duration`: "AD",
  `B. Decrease Award and C. Increase Duration`: "BC",
  `B. Decrease Award and D. Decrease Duration`: "BD",
};

// =============================================================================
// ROOT ELEMENT
// =============================================================================

@nsDeclarations
enum Namespaces {
  RR_SF424_5_0: "http://apply.grants.gov/forms/RR_SF424_5_0-V5.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
}

@name("RR_SF424_5_0")
@ns(Namespaces.RR_SF424_5_0)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/RR_SF424_5_0-V5.0.xsd")
@Mapping.for(xml, F.ResearchCover)
model Root {
  @Mapping.from(
    Path<[F.ResearchCover.application, F.ResearchApplication.submissionType]>
  )
  @name("SubmissionTypeCode")
  submissionTypeCode: string;

  @Mapping.from(
    Path<[F.ResearchCover.application, F.ResearchApplication.dateSubmitted]>
  )
  @name("SubmittedDate")
  submittedDate?: plainDate;

  @Mapping.from(
    Path<[F.ResearchCover.application, F.ResearchApplication.applicantId]>
  )
  @name("ApplicantID")
  applicantID?: string;

  @Mapping.from(
    Path<[
      F.ResearchCover.application,
      F.ResearchApplication.state,
      F.ResearchStateApplication.receivedDate
    ]>
  )
  @name("StateReceivedDate")
  stateReceivedDate?: plainDate;

  @Mapping.from(
    Path<[
      F.ResearchCover.application,
      F.ResearchApplication.state,
      F.ResearchStateApplication.applicationId
    ]>
  )
  @name("StateID")
  stateID?: string;

  @Mapping.from(
    Path<[F.ResearchCover.application, F.ResearchApplication.federalIdentifier]>
  )
  @name("FederalID")
  federalID?: string;

  @Mapping.from(
    Path<[
      F.ResearchCover.application,
      F.ResearchApplication.agencyRoutingNumber
    ]>
  )
  @name("AgencyRoutingNumber")
  agencyRoutingNumber?: string;

  @Mapping.from(
    Path<[
      F.ResearchCover.application,
      F.ResearchApplication.previousTrackingId
    ]>
  )
  @name("GGTrackingID")
  ggTrackingId?: string;

  @name("ApplicantInfo")
  applicantInfo: ApplicantInfo;

  @Mapping.from(
    Path<[
      F.ResearchCover.applicant,
      F.ResearchApplicant.organization,
      F.ResearchOrganization.ein
    ]>
  )
  @name("EmployerID")
  employerID: string;

  @Mapping.from(Path<[F.ResearchCover.applicant, F.ResearchApplicant.type]>)
  @name("ApplicantType")
  applicantType: ApplicantType;

  @name("ApplicationType")
  applicationType: ApplicationType;

  @Mapping.from(
    Path<[F.ResearchCover.opportunity, F.ResearchOpportunity.agencyName]>
  )
  @name("FederalAgencyName")
  federalAgencyName: string;

  @Mapping.from(
    Path<[
      F.ResearchCover.opportunity,
      F.ResearchOpportunity.assistanceListing,
      Questions.Opportunities.AssistanceListing.number
    ]>
  )
  @name("CFDANumber")
  cfdaNumber?: string;

  @Mapping.from(
    Path<[
      F.ResearchCover.opportunity,
      F.ResearchOpportunity.assistanceListing,
      Questions.Opportunities.AssistanceListing.title
    ]>
  )
  @name("ActivityTitle")
  activityTitle?: string;

  @Mapping.from(Path<[F.ResearchCover.project, F.ResearchProject.title]>)
  @name("ProjectTitle")
  projectTitle: string;

  @Mapping.from(Path<[F.ResearchCover.project, F.ResearchProject.timeline]>)
  @name("ProposedProjectPeriod")
  proposedProjectPeriod: ProjectPeriod;

  @name("CongressionalDistrict")
  congressionalDistrict: CongressionalDistrict;

  @Mapping.from(
    Path<[F.ResearchCover.contacts, F.ResearchContacts.projectDirector]>
  )
  @name("PDPIContactInfo")
  pDPIContactInfo: ResearchContact;

  @Mapping.from(Path<[F.ResearchCover.budget, F.ResearchBudget.fundingSources]>)
  @name("EstimatedProjectFunding")
  estimatedProjectFunding: Funding;

  @Mapping.from(
    Path<[F.ResearchCover.application, F.ResearchApplication.stateReview]>
  )
  @name("StateReview")
  stateReview: StateReview;

  @Mapping.from(
    Transform<yesNo, Path<[F.ResearchCover.certification, Certification.agree]>>
  )
  @name("TrustAgree")
  trustAgree: string;

  @Mapping.from(
    Path<[
      F.ResearchCover.attachments,
      F.ResearchAttachments.lobbyingDisclosure
    ]>
  )
  @name("SFLLLAttachment")
  sflllAttachment?: XSD.Att.AttachedFileDataType;

  @Mapping.from(
    Path<[
      F.ResearchCover.contacts,
      F.ResearchContacts.authorizedRepresentative
    ]>
  )
  @name("AORInfo")
  aorInfo: AuthorizedRepresentative;

  @Mapping.from(Path<[F.ResearchCover.certification, Certification.signature]>)
  @name("AOR_Signature")
  aorSignature: string;

  @Mapping.from(Path<[F.ResearchCover.certification, Certification.dateSigned]>)
  @name("AOR_SignedDate")
  aorSignedDate: plainDate;

  @Mapping.from(
    Path<[F.ResearchCover.attachments, F.ResearchAttachments.preApplication]>
  )
  @name("PreApplicationAttachment")
  preApplicationAttachment?: XSD.Att.AttachedFileDataType;

  @Mapping.from(
    Path<[F.ResearchCover.attachments, F.ResearchAttachments.coverLetter]>
  )
  @name("CoverLetterAttachment")
  coverLetterAttachment?: XSD.Att.AttachedFileDataType;

  @attribute @name("FormVersion") formVersion: "5.0";
}

// =============================================================================
// APPLICANT
// =============================================================================

@ns(Namespaces.RR_SF424_5_0)
model ApplicantInfo {
  @Mapping.from(
    Path<[F.ResearchCover.applicant, F.ResearchApplicant.organization]>
  )
  @name("OrganizationInfo")
  organizationInfo: Organization;

  @Mapping.from(
    Path<[F.ResearchCover.contacts, F.ResearchContacts.pointOfContact]>
  )
  @name("ContactPersonInfo")
  contactPersonInfo: ApplicantContact;
}

model Organization {
  @Mapping.from(F.ResearchOrganization.name)
  @ns(Namespaces.globLib)
  @name("OrganizationName")
  organizationName: string;

  @Mapping.from(F.ResearchOrganization.uei)
  @ns(Namespaces.globLib)
  @name("SAMUEI")
  samUei: string;

  @Mapping.from(F.ResearchOrganization.department)
  @ns(Namespaces.globLib)
  @name("Department")
  departmentName?: string;

  @Mapping.from(F.ResearchOrganization.division)
  @ns(Namespaces.globLib)
  @name("Division")
  divisionName?: string;

  @Mapping.from(F.ResearchOrganization.address)
  @ns(Namespaces.globLib)
  @name("Address")
  address: XSD.GlobLib.AddressDataTypeV3;

  // This imported optional element has no DAT answer. The form collects EmployerID once.
  @ns(Namespaces.globLib)
  @name("EIN")
  ein?: string;
}

@ns(Namespaces.RR_SF424_5_0)
model ApplicantContact {
  @Mapping.from(ContactPerson.name)
  @name("Name")
  name: XSD.GlobLib.HumanNameDataType;

  @Mapping.from(ContactPerson.title)
  @name("Title")
  title?: string;

  @Mapping.from(ContactPerson.address)
  @name("Address")
  address: XSD.GlobLib.AddressDataTypeV3;

  @Mapping.from(ContactPerson.phone)
  @name("Phone")
  phone: string;

  @Mapping.from(ContactPerson.fax)
  @name("Fax")
  fax?: string;

  @Mapping.from(ContactPerson.email)
  @name("Email")
  email?: string;
}

@ns(Namespaces.RR_SF424_5_0)
model ApplicantType {
  @Mapping.from(F.ResearchApplicantType.code)
  @name("ApplicantTypeCode")
  applicantTypeCode: string;

  @Mapping.from(F.ResearchApplicantType.otherSpecify)
  @name("ApplicantTypeCodeOtherExplanation")
  applicantTypeCodeOtherExplanation?: string;

  @Mapping.from(F.ResearchApplicantType.smallBusiness)
  @name("SmallBusinessOrganizationType")
  smallBusinessOrganizationType?: SmallBusiness;
}

@ns(Namespaces.RR_SF424_5_0)
model SmallBusiness {
  @Mapping.from(Transform<yesNo, F.ResearchSmallBusiness.womenOwned>)
  @name("isWomenOwned")
  isWomenOwned?: string;

  @Mapping.from(Transform<yesNo, F.ResearchSmallBusiness.sociallyDisadvantaged>)
  @name("isSociallyEconomicallyDisadvantaged")
  isSociallyEconomicallyDisadvantaged?: string;
}

// =============================================================================
// APPLICATION TYPE
// =============================================================================

@ns(Namespaces.RR_SF424_5_0)
model ApplicationType {
  @Mapping.from(
    Path<[F.ResearchCover.application, F.ResearchApplication.applicationType]>
  )
  @name("ApplicationTypeCode")
  applicationTypeCode: string;

  @Mapping.from(
    Lookup<
      Path<[
        F.ResearchCover.application,
        F.ResearchApplication.revision,
        F.ResearchRevision.type
      ]>,
      In = revisionCodes
    >
  )
  @name("RevisionCode")
  revisionCode?: string;

  @Mapping.from(
    Path<[
      F.ResearchCover.application,
      F.ResearchApplication.revision,
      F.ResearchRevision.otherSpecify
    ]>
  )
  @name("RevisionCodeOtherExplanation")
  revisionCodeOtherExplanation?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.ResearchCover.application,
        F.ResearchApplication.otherAgencies,
        F.ResearchOtherAgencies.submitted
      ]>
    >
  )
  @name("isOtherAgencySubmission")
  isOtherAgencySubmission: string;

  @Mapping.from(
    Path<[
      F.ResearchCover.application,
      F.ResearchApplication.otherAgencies,
      F.ResearchOtherAgencies.explanation
    ]>
  )
  @name("OtherAgencySubmissionExplanation")
  otherAgencySubmissionExplanation?: string;
}

// =============================================================================
// PROJECT
// =============================================================================

@ns(Namespaces.RR_SF424_5_0)
model ProjectPeriod {
  @Mapping.from(F.ResearchTimeline.startDate)
  @name("ProposedStartDate")
  proposedStartDate: plainDate;

  @Mapping.from(F.ResearchTimeline.endDate)
  @name("ProposedEndDate")
  proposedEndDate: plainDate;
}

@ns(Namespaces.RR_SF424_5_0)
model CongressionalDistrict {
  @Mapping.from(
    Path<[F.ResearchCover.applicant, F.ResearchApplicant.congressionalDistrict]>
  )
  @name("ApplicantCongressionalDistrict")
  applicantCongressionalDistrict: string;
}

// =============================================================================
// CONTACTS
// =============================================================================

@ns(Namespaces.RR_SF424_5_0)
model ResearchContact {
  @Mapping.from(Contact.name)
  @name("Name")
  name: XSD.GlobLib.HumanNameDataType;

  @Mapping.from(Contact.title)
  @name("Title")
  title?: string;

  @Mapping.from(Contact.address)
  @name("Address")
  address: XSD.GlobLib.AddressDataTypeV3;

  @Mapping.from(Contact.phone)
  @name("Phone")
  phone: string;

  @Mapping.from(Contact.fax)
  @name("Fax")
  fax?: string;

  @Mapping.from(Contact.email)
  @name("Email")
  email: string;

  @Mapping.from(Path<[Contact.organization, PersonOrganization.name]>)
  @name("OrganizationName")
  organizationName: string;

  @Mapping.from(Path<[Contact.organization, PersonOrganization.department]>)
  @name("Department")
  department?: string;

  @Mapping.from(Path<[Contact.organization, PersonOrganization.division]>)
  @name("Division")
  division?: string;
}

@ns(Namespaces.RR_SF424_5_0)
model AuthorizedRepresentative {
  ...PickProperties<ResearchContact, "name">;

  @Mapping.from(Contact.title)
  @name("Title")
  title: string;

  ...OmitProperties<ResearchContact, "name" | "title">;
}

// =============================================================================
// FUNDING AND STATE REVIEW
// =============================================================================

@ns(Namespaces.RR_SF424_5_0)
model Funding {
  @Mapping.from(
    Transform<
      Mappings.Transforms.Transformation.currencyFormat,
      F.ResearchFundingSources.federal
    >
  )
  @name("TotalEstimatedAmount")
  totalEstimatedAmount: string;

  @Mapping.from(
    Transform<
      Mappings.Transforms.Transformation.currencyFormat,
      F.ResearchFundingSources.nonFederal
    >
  )
  @name("TotalNonfedrequested")
  totalNonfedrequested: string;

  @Mapping.from(
    Transform<
      Mappings.Transforms.Transformation.currencyFormat,
      F.ResearchFundingSources.total
    >
  )
  @name("TotalfedNonfedrequested")
  totalfedNonfedrequested: string;

  @Mapping.from(
    Transform<
      Mappings.Transforms.Transformation.currencyFormat,
      F.ResearchFundingSources.programIncome
    >
  )
  @name("EstimatedProgramIncome")
  estimatedProgramIncome: string;
}

@ns(Namespaces.RR_SF424_5_0)
model StateReview {
  @Mapping.from(F.ResearchStateReview.status)
  @name("StateReviewCodeType")
  stateReviewCodeType: string;

  @Mapping.from(F.ResearchStateReview.date)
  @name("StateReviewDate")
  stateReviewDate?: plainDate;
}
