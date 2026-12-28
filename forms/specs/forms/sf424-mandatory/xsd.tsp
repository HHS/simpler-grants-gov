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

namespace XSD.SF424Mandatory30;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias Transformation = Mappings.Transforms.Transformation;
alias F = Forms.SF424Mandatory;
alias Certification = Questions.Certifications.Certification;
alias AssistanceListing = Questions.Opportunities.AssistanceListing;

@nsDeclarations
enum Namespaces {
  SF424_Mandatory_3_0: "http://apply.grants.gov/forms/SF424_Mandatory_3_0-V3.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  att: "http://apply.grants.gov/system/Attachments-V1.0",
  glob: "http://apply.grants.gov/system/Global-V1.0",
  codes: "http://apply.grants.gov/system/UniversalCodes-V2.0",
}
@name("SF424_Mandatory_3_0")
@ns(Namespaces.SF424_Mandatory_3_0)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/SF424_Mandatory_3_0-V3.0.xsd")
@Mapping.for(grantsGovXml, F.SF424Mandatory)
model Root {
  @Mapping.from(
    Lookup<
      Path<[
        F.SF424Mandatory.application,
        F.MandatoryApplication.submissionType
      ]>,
      In = #{ `Funding Request`: "FundingRequest" },
      Else = Path<[
        F.SF424Mandatory.application,
        F.MandatoryApplication.submissionType
      ]>
    >
  )
  @name("TypeOfSubmission")
  typeOfSubmission: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.application,
      F.MandatoryApplication.submissionTypeOther
    ]>
  )
  @name("TypeOfSubmissionOtherDescription")
  typeOfSubmissionOtherDescription?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.application,
      F.MandatoryApplication.frequency,
      F.MandatoryFrequency.code
    ]>
  )
  @name("Frequency")
  frequency: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.application,
      F.MandatoryApplication.frequency,
      F.MandatoryFrequency.other
    ]>
  )
  @name("FrequencyOtherDescription")
  frequencyOtherDescription?: string;

  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SF424Mandatory.application,
        F.MandatoryApplication.consolidatedRequest,
        F.MandatoryConsolidatedRequest.answer
      ]>
    >
  )
  @name("ConsolidatedRequest")
  consolidatedRequest?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.application,
      F.MandatoryApplication.consolidatedRequest,
      F.MandatoryConsolidatedRequest.explanation
    ]>
  )
  @name("ConsolidatedRequestExplanation")
  consolidatedRequestExplanation?: string;

  @Mapping.from(
    Path<[F.SF424Mandatory.application, F.MandatoryApplication.version]>
  )
  @name("Version")
  version: string;

  @Mapping.from(
    Path<[F.SF424Mandatory.application, F.MandatoryApplication.dateReceived]>
  )
  @name("ReceivedDate")
  receivedDate: plainDate;

  @Mapping.from(
    Path<[F.SF424Mandatory.application, F.MandatoryApplication.applicantId]>
  )
  @name("ApplicantID")
  applicantId?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.application,
      F.MandatoryApplication.federalEntityIdentifier
    ]>
  )
  @name("FederalEntityID")
  federalEntityId?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.application,
      F.MandatoryApplication.federalAwardIdentifier
    ]>
  )
  @name("FederalAwardID")
  federalAwardId?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.application,
      F.MandatoryApplication.state,
      F.MandatoryApplicationState.receivedDate
    ]>
  )
  @name("StateReceivedDate")
  stateReceivedDate?: plainDate;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.application,
      F.MandatoryApplication.state,
      F.MandatoryApplicationState.applicationId
    ]>
  )
  @name("StateApplicationID")
  stateApplicationId?: string;

  @Mapping.from(
    Path<[F.SF424Mandatory.applicant, F.MandatoryApplicant.organization]>
  )
  @name("Organization")
  organization?: Organization;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.pointOfContact,
      F.MandatoryPointOfContact.name
    ]>
  )
  @name("ContactName")
  contactName: XSD.GlobLib.HumanNameDataType;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.pointOfContact,
      F.MandatoryPointOfContact.title
    ]>
  )
  @name("ContactTitle")
  contactTitle?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.pointOfContact,
      F.MandatoryPointOfContact.organization,
      F.MandatoryContactOrganization.name
    ]>
  )
  @name("ContactOrganizationalAffiliation")
  contactOrganizationalAffiliation?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.pointOfContact,
      F.MandatoryPointOfContact.phone
    ]>
  )
  @name("ContactPhoneNumber")
  contactPhoneNumber: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.pointOfContact,
      F.MandatoryPointOfContact.fax
    ]>
  )
  @name("ContactFax")
  contactFax?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.pointOfContact,
      F.MandatoryPointOfContact.email
    ]>
  )
  @name("ContactEmail")
  contactEmail: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.applicant,
      F.MandatoryApplicant.type,
      F.MandatoryApplicantType.code
    ]>
  )
  @name("ApplicantType")
  applicantType: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.applicant,
      F.MandatoryApplicant.type,
      F.MandatoryApplicantType.otherSpecify
    ]>
  )
  @name("OtherTypeApplicant")
  otherTypeApplicant?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.applicant,
      F.MandatoryApplicant.type,
      F.MandatoryApplicantType.additionalDescription
    ]>
  )
  @name("AdditionalApplicantTypeDescription")
  additionalApplicantTypeDescription?: string;

  @Mapping.from(
    Path<[F.SF424Mandatory.opportunity, F.MandatoryOpportunity.agencyName]>
  )
  @name("AgencyName")
  agencyName: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.opportunity,
      F.MandatoryOpportunity.assistanceListing,
      AssistanceListing.number
    ]>
  )
  @name("CFDANumber")
  cfdaNumber?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.opportunity,
      F.MandatoryOpportunity.assistanceListing,
      AssistanceListing.title
    ]>
  )
  @name("CFDATitle")
  cfdaTitle?: string;

  @Mapping.from(Path<[F.SF424Mandatory.project, F.MandatoryProject.title]>)
  @name("DescriptiveProjectTitle")
  descriptiveProjectTitle: string;

  @Mapping.from(
    Path<[F.SF424Mandatory.project, F.MandatoryProject.areasAffected]>
  )
  @name("AreasAffectedByFunding")
  areasAffectedByFunding?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.applicant,
      F.MandatoryApplicant.congressionalDistrict
    ]>
  )
  @name("CongressionalDistrictApplicant")
  congressionalDistrictApplicant: string;

  @Mapping.from(
    Path<[F.SF424Mandatory.project, F.MandatoryProject.congressionalDistrict]>
  )
  @name("CongressionalDistrictProject")
  congressionalDistrictProject?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.project,
      F.MandatoryProject.additionalCongressionalDistricts
    ]>
  )
  @name("AdditionalCongressionalDistricts")
  additionalCongressionalDistricts?: XSD.Att.AttachedFileDataType;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.budget,
      F.MandatoryBudget.fundingPeriod,
      F.MandatoryFundingPeriod.startDate
    ]>
  )
  @name("FundingPeriodStartDate")
  fundingPeriodStartDate: plainDate;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.budget,
      F.MandatoryBudget.fundingPeriod,
      F.MandatoryFundingPeriod.endDate
    ]>
  )
  @name("FundingPeriodEndDate")
  fundingPeriodEndDate: plainDate;

  @Mapping.from(
    Transform<
      Transformation.currencyFormat,
      Path<[
        F.SF424Mandatory.budget,
        F.MandatoryBudget.fundingSources,
        F.MandatoryFundingSources.federal
      ]>
    >
  )
  @name("EstimatedFundingFederal")
  estimatedFundingFederal: string;

  @Mapping.from(
    Transform<
      Transformation.currencyFormat,
      Path<[
        F.SF424Mandatory.budget,
        F.MandatoryBudget.fundingSources,
        F.MandatoryFundingSources.match
      ]>
    >
  )
  @name("EstimatedFundingMatch")
  estimatedFundingMatch?: string;

  @Mapping.from(
    Lookup<
      Path<[
        F.SF424Mandatory.application,
        F.MandatoryApplication.stateReview,
        F.MandatoryStateReview.status
      ]>,
      In = #{
        `a. This submission was made available to the State under Executive Order 12372 Process for review on`: "StateReviewAvailable",
        `b. Program is subject to E.O. 12372 but has not been selected by State for review.`: "StateReviewNotSelected",
        `c. Program is not covered by E.O. 12372.`: "StateReviewNotNeeded",
      }
    >
  )
  @name("SubmissionUnderReview")
  submissionUnderReview: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.application,
      F.MandatoryApplication.stateReview,
      F.MandatoryStateReview.date
    ]>
  )
  @name("StateReviewAvailableDate")
  stateReviewAvailableDate?: plainDate;

  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        F.SF424Mandatory.applicant,
        F.MandatoryApplicant.delinquentFederalDebt,
        F.MandatoryDelinquentFederalDebt.answer
      ]>
    >
  )
  @name("DelinquentOnFederalDebt")
  delinquentOnFederalDebt: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.applicant,
      F.MandatoryApplicant.delinquentFederalDebt,
      F.MandatoryDelinquentFederalDebt.explanation
    ]>
  )
  @name("DelinquentFederalDebtExplanation")
  delinquentFederalDebtExplanation?: string;

  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[F.SF424Mandatory.certification, Certification.agree]>
    >
  )
  @name("ApplicationCertification")
  applicationCertification: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.authorizedRepresentative,
      F.MandatoryAuthorizedRepresentative.name
    ]>
  )
  @name("AuthorizedRepresentativeName")
  authorizedRepresentativeName: XSD.GlobLib.HumanNameDataType;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.authorizedRepresentative,
      F.MandatoryAuthorizedRepresentative.title
    ]>
  )
  @name("AuthorizedRepresentativeTitle")
  authorizedRepresentativeTitle: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.authorizedRepresentative,
      F.MandatoryAuthorizedRepresentative.organization,
      F.MandatoryRepresentativeOrganization.name
    ]>
  )
  @name("AuthorizedRepresentativeOrganizationalAffiliation")
  authorizedRepresentativeOrganizationalAffiliation?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.authorizedRepresentative,
      F.MandatoryAuthorizedRepresentative.phone
    ]>
  )
  @name("AuthorizedRepresentativePhoneNumber")
  authorizedRepresentativePhoneNumber: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.authorizedRepresentative,
      F.MandatoryAuthorizedRepresentative.fax
    ]>
  )
  @name("AuthorizedRepresentativeFax")
  authorizedRepresentativeFax?: string;

  @Mapping.from(
    Path<[
      F.SF424Mandatory.contacts,
      F.MandatoryContacts.authorizedRepresentative,
      F.MandatoryAuthorizedRepresentative.email
    ]>
  )
  @name("AuthorizedRepresentativeEmail")
  authorizedRepresentativeEmail: string;

  @Mapping.from(Path<[F.SF424Mandatory.certification, Certification.signature]>)
  @name("AuthorizedRepresentativeSignature")
  authorizedRepresentativeSignature: string;

  @Mapping.from(
    Path<[F.SF424Mandatory.certification, Certification.dateSigned]>
  )
  @name("AuthorizedRepresentativeSignatureDate")
  authorizedRepresentativeSignatureDate: plainDate;

  @name("attachments")
  attachments?: SupportingDocuments;

  @attribute @name("FormVersion") formVersion: "3.0";
}

@ns(Namespaces.globLib)
model Organization {
  @Mapping.from(F.MandatoryApplicantOrganization.name)
  @name("OrganizationName")
  organizationName: string;

  @Mapping.from(F.MandatoryApplicantOrganization.uei)
  @name("SAMUEI")
  sAMUEI: string;

  @Mapping.from(F.MandatoryApplicantOrganization.department)
  @name("DepartmentName")
  departmentName?: string;

  @Mapping.from(F.MandatoryApplicantOrganization.division)
  @name("DivisionName")
  divisionName?: string;

  @Mapping.from(F.MandatoryApplicantOrganization.address)
  @name("Address")
  address: XSD.GlobLib.AddressDataTypeV3;

  @Mapping.from(F.MandatoryApplicantOrganization.ein)
  @name("EIN")
  eIN?: string;
}

@ns(Namespaces.att)
model SupportingDocuments {
  @name("AttachedFile")
  @Mapping.from(
    Path<[F.SF424Mandatory.attachments, F.MandatoryAttachments.additional]>
  )
  @maxItems(100)
  attachedFile: XSD.Att.AttachedFileDataType[];
}
