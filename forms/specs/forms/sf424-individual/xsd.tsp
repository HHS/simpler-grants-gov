import "@typespec/xml";
import "form-library-xml";
import "simpler-forms";

import "#mapping/targets.tsp";
import "#mapping/transforms.tsp";
import "#xsd/global-library.tsp";

import "./form.tsp";

using TypeSpec.Xml;
using SimplerForms;

/** SF424_Individual_2_0-V2.0.xsd */
namespace XSD.SF424Individual20;

alias grantsGovXml = Mappings.Target.grantsGovXml;
alias Transformation = Mappings.Transforms.Transformation;
alias SF424Individual = Forms.SF424Individual.SF424Individual;
alias Opportunity = Forms.SF424Individual.SF424IndividualOpportunity;
alias AssistanceListing = Questions.Opportunities.AssistanceListing;
alias Application = Forms.SF424Individual.SF424IndividualApplication;
alias Applicant = Forms.SF424Individual.SF424IndividualApplicant;
alias Citizenship = Forms.SF424Individual.SF424IndividualCitizenship;
alias Project = Forms.SF424Individual.SF424IndividualProject;
alias Timeline = Forms.SF424Individual.SF424IndividualProjectTimeline;
alias PointOfContact = Forms.SF424Individual.SF424IndividualPointOfContact;
alias Certification = Questions.Certifications.Certification;
alias GlobLib = XSD.GlobLib;

// =============================================================================
// ROOT ELEMENT
// =============================================================================

@nsDeclarations
enum Namespaces {
  SF424_Individual_2_0: "http://apply.grants.gov/forms/SF424_Individual_2_0-V2.0",
  globLib: "http://apply.grants.gov/system/GlobalLibrary-V2.0",
  codes: "http://apply.grants.gov/system/UniversalCodes-V2.0",
}

@name("SF424_Individual_2_0")
@ns(Namespaces.SF424_Individual_2_0)
@GrantsGov.xsd("https://apply07.grants.gov/apply/forms/schemas/SF424_Individual_2_0-V2.0.xsd")
@Mapping.for(grantsGovXml, SF424Individual)
model Root {
  @Mapping.from(Path<[SF424Individual.opportunity, Opportunity.agencyName]>)
  @name("FederalAgency")
  federalAgency: string;

  @Mapping.from(
    Path<[
      SF424Individual.opportunity,
      Opportunity.assistanceListing,
      AssistanceListing.number
    ]>
  )
  @name("CFDANumber")
  cfdaNumber?: string;

  @Mapping.from(
    Path<[
      SF424Individual.opportunity,
      Opportunity.assistanceListing,
      AssistanceListing.title
    ]>
  )
  @name("CFDATitle")
  cfdaTitle?: string;

  @Mapping.from(Path<[SF424Individual.application, Application.dateReceived]>)
  @name("Date_Received")
  dateReceived: plainDate;

  @Mapping.from(Path<[SF424Individual.opportunity, Opportunity.number]>)
  @name("OpportunityID")
  opportunityId: string;

  @Mapping.from(Path<[SF424Individual.opportunity, Opportunity.title]>)
  @name("OpportunityTitle")
  opportunityTitle: string;

  @Mapping.from(
    Path<[
      SF424Individual.contacts,
      Forms.SF424Individual.SF424IndividualContacts.pointOfContact,
      PointOfContact.name
    ]>
  )
  @name("AuthorizedRepresentativeName")
  name: GlobLib.HumanNameDataType;

  @Mapping.from(
    Path<[
      SF424Individual.contacts,
      Forms.SF424Individual.SF424IndividualContacts.pointOfContact,
      PointOfContact.fax
    ]>
  )
  @name("AuthorizedRepresentativeFax")
  fax?: string;

  @Mapping.from(
    Path<[
      SF424Individual.contacts,
      Forms.SF424Individual.SF424IndividualContacts.pointOfContact,
      PointOfContact.email
    ]>
  )
  @name("AuthorizedRepresentativeEmail")
  email: string;

  @Mapping.from(
    Path<[
      SF424Individual.contacts,
      Forms.SF424Individual.SF424IndividualContacts.pointOfContact,
      PointOfContact.phone
    ]>
  )
  @name("AuthorizedRepresentativePhoneNumber")
  phone: string;

  @Mapping.from(
    Path<[
      SF424Individual.contacts,
      Forms.SF424Individual.SF424IndividualContacts.pointOfContact,
      PointOfContact.eveningPhone
    ]>
  )
  @name("EveningPhone")
  eveningPhone?: string;

  @Mapping.from(
    Path<[
      SF424Individual.contacts,
      Forms.SF424Individual.SF424IndividualContacts.pointOfContact,
      PointOfContact.address
    ]>
  )
  @name("AuthorizedRepresentativeAddress")
  address: GlobLib.AddressDataTypeV3;

  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[
        SF424Individual.applicant,
        Applicant.person,
        Forms.SF424Individual.SF424IndividualPerson.citizenship,
        Citizenship.isUsCitizen
      ]>
    >
  )
  @name("citizenship")
  citizenship: string;

  @Mapping.from(
    Path<[
      SF424Individual.applicant,
      Applicant.person,
      Forms.SF424Individual.SF424IndividualPerson.citizenship,
      Citizenship.alienRegistrationNumber
    ]>
  )
  @name("AlienRegistrationNumber")
  alienNumber?: string;

  @Mapping.from(
    Path<[
      SF424Individual.applicant,
      Applicant.person,
      Forms.SF424Individual.SF424IndividualPerson.citizenship,
      Citizenship.country
    ]>
  )
  @name("CountryofOrigin")
  country?: string;

  @Mapping.from(
    Path<[
      SF424Individual.applicant,
      Applicant.person,
      Forms.SF424Individual.SF424IndividualPerson.citizenship,
      Citizenship.residencyStartDate
    ]>
  )
  @name("VisitDate")
  visitDate?: plainDate;

  @Mapping.from(
    Path<[SF424Individual.applicant, Applicant.congressionalDistrict]>
  )
  @name("CongressionalDistrictApplicant")
  district: string;

  @Mapping.from(Path<[SF424Individual.project, Project.title]>)
  @name("ProjectTitle")
  title: string;

  @Mapping.from(Path<[SF424Individual.project, Project.description]>)
  @name("ProjectDescription")
  description: string;

  @Mapping.from(
    Path<[SF424Individual.project, Project.timeline, Timeline.startDate]>
  )
  @name("FundingPeriodStartDate")
  startDate: plainDate;

  @Mapping.from(
    Path<[SF424Individual.project, Project.timeline, Timeline.endDate]>
  )
  @name("FundingPeriodEndDate")
  endDate: plainDate;

  @Mapping.from(
    Transform<
      Transformation.booleanToYesNo,
      Path<[SF424Individual.certification, Certification.agree]>
    >
  )
  @name("ApplicationCertification")
  agree: string;

  @Mapping.from(Path<[SF424Individual.certification, Certification.signature]>)
  @name("AORSignature")
  signature: string;

  @Mapping.from(Path<[SF424Individual.certification, Certification.dateSigned]>)
  @name("AORDate")
  dateSigned: plainDate;

  @attribute @name("FormVersion") formVersion: "2.0";
}
