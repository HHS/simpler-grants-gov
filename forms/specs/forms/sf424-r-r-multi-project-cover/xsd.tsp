import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/attachments.tsp";

import "../sf424-r-r/xsd.tsp";
import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** RR_SF424_Multi_Project_Cover_4_0-V4.0.xsd */
namespace XSD.SF424ResearchMultiProject40;

alias xml = Mappings.Target.grantsGovXml;
alias F = Forms.SF424ResearchMultiProject;
alias Certification = Forms.SF424ResearchMultiProject.MultiProjectCertification;
alias Contact = Forms.SF424ResearchMultiProject.MultiProjectContact;
alias ContactPerson = Forms.SF424ResearchMultiProject.MultiProjectContactPerson;
alias PersonOrganization = Forms.SF424ResearchMultiProject.MultiProjectPersonOrganization;
alias Address = Forms.SF424ResearchMultiProject.MultiProjectAddress;
alias Name = Forms.SF424ResearchMultiProject.MultiProjectName;
alias Listing = Questions.Opportunities.AssistanceListing;
alias yesNo = Mappings.Transforms.Transformation.booleanToYesNo;
alias currency = Mappings.Transforms.Transformation.currencyFormat;

// =============================================================================
// ROOT ELEMENT
// =============================================================================

// Every element is optional. The XSD declares its own optional organization, address, and
// name types, so their child elements are in this form's namespace, not `globLib`.
@nsDeclarations
enum Namespaces {
  RR_SF424_Multi_Project_Cover_4_0: "http://apply.grants.gov/forms/RR_SF424_Multi_Project_Cover_4_0-V4.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
}

@name("RR_SF424_Multi_Project_Cover_4_0")
@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/RR_SF424_Multi_Project_Cover_4_0-V4.0.xsd")
@Mapping.for(xml, F.MultiProjectCover)
model Root {
  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.submissionType
    ]>
  )
  @name("SubmissionTypeCode")
  submissionTypeCode?: string;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.dateSubmitted
    ]>
  )
  @name("SubmittedDate")
  submittedDate?: plainDate;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.applicantId
    ]>
  )
  @name("ApplicantID")
  applicantID?: string;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.state,
      Forms.SF424Research.ResearchStateApplication.receivedDate
    ]>
  )
  @name("StateReceivedDate")
  stateReceivedDate?: plainDate;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.state,
      Forms.SF424Research.ResearchStateApplication.applicationId
    ]>
  )
  @name("StateID")
  stateID?: string;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.federalIdentifier
    ]>
  )
  @name("FederalID")
  federalID?: string;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.agencyRoutingNumber
    ]>
  )
  @name("AgencyRoutingNumber")
  agencyRoutingNumber?: string;

  // R&R's `GGTrackingID`: the same previous Grants.gov tracking ID, renamed.
  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.previousTrackingId
    ]>
  )
  @name("GrantsTrackingNumber")
  grantsTrackingNumber?: string;

  @name("ApplicantInfo")
  applicantInfo?: ApplicantInfo;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.applicant,
      F.MultiProjectApplicant.organization,
      F.MultiProjectOrganization.ein
    ]>
  )
  @name("EmployerID")
  employerID?: string;

  @Mapping.from(
    Path<[F.MultiProjectCover.applicant, F.MultiProjectApplicant.type]>
  )
  @name("ApplicantType")
  applicantType?: ApplicantType;

  @name("ApplicationType")
  applicationType?: ApplicationType;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.opportunity,
      F.MultiProjectOpportunity.agencyName
    ]>
  )
  @name("FederalAgencyName")
  federalAgencyName?: string;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.opportunity,
      F.MultiProjectOpportunity.assistanceListing,
      Listing.number
    ]>
  )
  @name("CFDANumber")
  cfdaNumber?: string;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.opportunity,
      F.MultiProjectOpportunity.assistanceListing,
      Listing.title
    ]>
  )
  @name("ActivityTitle")
  activityTitle?: string;

  @Mapping.from(
    Path<[F.MultiProjectCover.project, F.MultiProjectProject.title]>
  )
  @name("ProjectTitle")
  projectTitle?: string;

  @Mapping.from(
    Path<[F.MultiProjectCover.project, F.MultiProjectProject.timeline]>
  )
  @name("ProposedProjectPeriod")
  proposedProjectPeriod?: ProjectPeriod;

  @name("CongressionalDistrict")
  congressionalDistrict?: CongressionalDistrict;

  @Mapping.from(
    Path<[F.MultiProjectCover.contacts, F.MultiProjectContacts.projectDirector]>
  )
  @name("PDPIContactInfo")
  pDPIContactInfo?: OrganizationContactPerson;

  @Mapping.from(
    Path<[F.MultiProjectCover.budget, F.MultiProjectBudget.fundingSources]>
  )
  @name("EstimatedProjectFunding")
  estimatedProjectFunding?: Funding;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.stateReview
    ]>
  )
  @name("StateReview")
  stateReview?: StateReview;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[F.MultiProjectCover.certification, Certification.agree]>
    >
  )
  @name("TrustAgree")
  trustAgree?: string;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.attachments,
      Forms.SF424Research.ResearchAttachments.lobbyingDisclosure
    ]>
  )
  @name("SFLLLAttachment")
  sflllAttachment?: XSD.Att.AttachedFileDataType;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.contacts,
      F.MultiProjectContacts.authorizedRepresentative
    ]>
  )
  @name("AORInfo")
  aorInfo?: OrganizationContactPerson;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.attachments,
      Forms.SF424Research.ResearchAttachments.preApplication
    ]>
  )
  @name("PreApplicationAttachment")
  preApplicationAttachment?: XSD.Att.AttachedFileDataType;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.attachments,
      Forms.SF424Research.ResearchAttachments.coverLetter
    ]>
  )
  @name("CoverLetterAttachment")
  coverLetterAttachment?: XSD.Att.AttachedFileDataType;

  // Unlike R&R, the signature follows the attachments.
  @Mapping.from(
    Path<[F.MultiProjectCover.certification, Certification.signature]>
  )
  @name("AOR_Signature")
  aorSignature?: string;

  @Mapping.from(
    Path<[F.MultiProjectCover.certification, Certification.dateSigned]>
  )
  @name("AOR_SignedDate")
  aorSignedDate?: plainDate;

  @attribute @name("FormVersion") formVersion: "4.0";
}

// =============================================================================
// APPLICANT
// =============================================================================

@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model ApplicantInfo {
  @Mapping.from(
    Path<[F.MultiProjectCover.applicant, F.MultiProjectApplicant.organization]>
  )
  @name("OrganizationInfo")
  organizationInfo?: OptionalOrganization;

  @Mapping.from(
    Path<[F.MultiProjectCover.contacts, F.MultiProjectContacts.pointOfContact]>
  )
  @name("ContactPersonInfo")
  contactPersonInfo?: ApplicantContact;
}

/** `OptionalOrganizationType` */
@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model OptionalOrganization {
  @Mapping.from(F.MultiProjectOrganization.name)
  @name("OrganizationName")
  organizationName?: string;

  @Mapping.from(F.MultiProjectOrganization.uei)
  @name("SAMUEI")
  samUei?: string;

  @Mapping.from(F.MultiProjectOrganization.department)
  @name("Department")
  department?: string;

  @Mapping.from(F.MultiProjectOrganization.division)
  @name("Division")
  division?: string;

  @Mapping.from(F.MultiProjectOrganization.address)
  @name("Address")
  address?: OptionalAddress;

  // This optional element has no DAT answer. The form collects EmployerID once.
  @name("EIN")
  ein?: string;
}

/** `OptionalAddressType`. State and Province are an `xs:choice`. */
@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model OptionalAddress {
  @Mapping.from(Address.street1)
  @name("Street1")
  street1?: string;

  @Mapping.from(Address.street2)
  @name("Street2")
  street2?: string;

  @Mapping.from(Address.city)
  @name("City")
  city?: string;

  @Mapping.from(Address.county)
  @name("County")
  county?: string;

  @Mapping.from(
    Address.state,
    When<Is<Address.country, "in", ["USA: UNITED STATES", null]>>
  )
  @name("State")
  state?: string;

  @Mapping.from(
    Address.province,
    When<And<[
      Not<Is<Address.country, "eq", "USA: UNITED STATES">>,
      Exists<Address.country>
    ]>>
  )
  @name("Province")
  province?: string;

  @Mapping.from(Address.zipCode)
  @name("ZipPostalCode")
  zipPostalCode?: string;

  @Mapping.from(Address.country)
  @name("Country")
  country?: string;
}

/** `OptionalHumanNameType` */
@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model OptionalHumanName {
  @Mapping.from(Name.prefix)
  @name("PrefixName")
  prefixName?: string;

  @Mapping.from(Name.firstName)
  @name("FirstName")
  firstName?: string;

  @Mapping.from(Name.middleName)
  @name("MiddleName")
  middleName?: string;

  @Mapping.from(Name.lastName)
  @name("LastName")
  lastName?: string;

  @Mapping.from(Name.suffix)
  @name("SuffixName")
  suffixName?: string;
}

@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model ApplicantContact {
  @Mapping.from(ContactPerson.name)
  @name("Name")
  name?: OptionalHumanName;

  @Mapping.from(ContactPerson.title)
  @name("Title")
  title?: string;

  @Mapping.from(ContactPerson.address)
  @name("Address")
  address?: OptionalAddress;

  @Mapping.from(ContactPerson.phone)
  @name("Phone")
  phone?: string;

  @Mapping.from(ContactPerson.fax)
  @name("Fax")
  fax?: string;

  @Mapping.from(ContactPerson.email)
  @name("Email")
  email?: string;
}

@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model ApplicantType {
  @Mapping.from(F.MultiProjectApplicantType.code)
  @name("ApplicantTypeCode")
  applicantTypeCode?: string;

  @Mapping.from(F.MultiProjectApplicantType.otherSpecify)
  @name("ApplicantTypeCodeOtherExplanation")
  applicantTypeCodeOtherExplanation?: string;

  @Mapping.from(F.MultiProjectApplicantType.smallBusiness)
  @name("SmallBusinessOrganizationType")
  smallBusinessOrganizationType?: SmallBusiness;
}

@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model SmallBusiness {
  @Mapping.from(
    Transform<yesNo, Forms.SF424Research.ResearchSmallBusiness.womenOwned>
  )
  @name("isWomenOwned")
  isWomenOwned?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Forms.SF424Research.ResearchSmallBusiness.sociallyDisadvantaged
    >
  )
  @name("isSociallyEconomicallyDisadvantaged")
  isSociallyEconomicallyDisadvantaged?: string;
}

// =============================================================================
// APPLICATION TYPE
// =============================================================================

@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model ApplicationType {
  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.applicationType
    ]>
  )
  @name("ApplicationTypeCode")
  applicationTypeCode?: string;

  @Mapping.from(
    Lookup<
      Path<[
        F.MultiProjectCover.application,
        F.MultiProjectApplication.revision,
        F.MultiProjectRevision.type
      ]>,
      In = XSD.SF424Research50.revisionCodes
    >
  )
  @name("RevisionCode")
  revisionCode?: string;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.revision,
      F.MultiProjectRevision.otherSpecify
    ]>
  )
  @name("RevisionCodeOtherExplanation")
  revisionCodeOtherExplanation?: string;

  @Mapping.from(
    Transform<
      yesNo,
      Path<[
        F.MultiProjectCover.application,
        F.MultiProjectApplication.otherAgencies,
        F.MultiProjectOtherAgencies.submitted
      ]>
    >
  )
  @name("isOtherAgencySubmission")
  isOtherAgencySubmission?: string;

  @Mapping.from(
    Path<[
      F.MultiProjectCover.application,
      F.MultiProjectApplication.otherAgencies,
      F.MultiProjectOtherAgencies.explanation
    ]>
  )
  @name("OtherAgencySubmissionExplanation")
  otherAgencySubmissionExplanation?: string;
}

// =============================================================================
// PROJECT
// =============================================================================

@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model ProjectPeriod {
  @Mapping.from(F.MultiProjectTimeline.startDate)
  @name("ProposedStartDate")
  proposedStartDate?: plainDate;

  @Mapping.from(F.MultiProjectTimeline.endDate)
  @name("ProposedEndDate")
  proposedEndDate?: plainDate;
}

@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model CongressionalDistrict {
  @Mapping.from(
    Path<[
      F.MultiProjectCover.applicant,
      F.MultiProjectApplicant.congressionalDistrict
    ]>
  )
  @name("ApplicantCongressionalDistrict")
  applicantCongressionalDistrict?: string;
}

// =============================================================================
// CONTACTS
// =============================================================================

// `OrganizationContactPersonDataType` and `AORInfoType`, identical here: R&R's AOR requires its
// title, this form's does not.
@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model OrganizationContactPerson {
  @Mapping.from(Contact.name)
  @name("Name")
  name?: OptionalHumanName;

  @Mapping.from(Contact.title)
  @name("Title")
  title?: string;

  @Mapping.from(Contact.address)
  @name("Address")
  address?: OptionalAddress;

  @Mapping.from(Contact.phone)
  @name("Phone")
  phone?: string;

  @Mapping.from(Contact.fax)
  @name("Fax")
  fax?: string;

  @Mapping.from(Contact.email)
  @name("Email")
  email?: string;

  @Mapping.from(Path<[Contact.organization, PersonOrganization.name]>)
  @name("OrganizationName")
  organizationName?: string;

  @Mapping.from(Path<[Contact.organization, PersonOrganization.department]>)
  @name("Department")
  department?: string;

  @Mapping.from(Path<[Contact.organization, PersonOrganization.division]>)
  @name("Division")
  division?: string;
}

// =============================================================================
// FUNDING AND STATE REVIEW
// =============================================================================

@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model Funding {
  @Mapping.from(Transform<currency, F.MultiProjectFundingSources.federal>)
  @name("TotalEstimatedAmount")
  totalEstimatedAmount?: string;

  @Mapping.from(Transform<currency, F.MultiProjectFundingSources.nonFederal>)
  @name("TotalNonfedrequested")
  totalNonfedrequested?: string;

  @Mapping.from(Transform<currency, F.MultiProjectFundingSources.total>)
  @name("TotalfedNonfedrequested")
  totalfedNonfedrequested?: string;

  @Mapping.from(Transform<currency, F.MultiProjectFundingSources.programIncome>)
  @name("EstimatedProgramIncome")
  estimatedProgramIncome?: string;
}

@ns(Namespaces.RR_SF424_Multi_Project_Cover_4_0)
model StateReview {
  @Mapping.from(F.MultiProjectStateReview.status)
  @name("StateReviewCodeType")
  stateReviewCodeType?: string;

  @Mapping.from(F.MultiProjectStateReview.date)
  @name("StateReviewDate")
  stateReviewDate?: plainDate;
}
