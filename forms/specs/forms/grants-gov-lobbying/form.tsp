import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#forms/sf424/form.tsp";
import "#forms/sf424-r-r/form.tsp";
import "#forms/sf424-mandatory/form.tsp";
import "#forms/sf424-short/form.tsp";
import "#questions/organization/index.tsp";
import "#questions/certification/signer.tsp";

import "./examples.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.GrantsGovLobbying;

alias Sources = Population.Sources;
alias Help = PrefillHelp.Editable;
alias CoverSheetOrgName = Path<[
  Sources.common,
  Proposal.applicant,
  Applicant.organization,
  ApplicantOrganization.name
]>;
alias CoverSheetSignerName = Path<[
  Sources.common,
  Proposal.contacts,
  Contacts.authorizedRepresentative,
  Contact.name
]>;
alias CoverSheetSignerTitle = Path<[
  Sources.common,
  Proposal.contacts,
  Contacts.authorizedRepresentative,
  Contact.title
]>;

// Put a read-only rule on each part of the signer's name. A rule on the whole name doesn't reach
// the parts that the layout flattens.
alias Name = Questions.People.PersonName;
alias SignerNamePart<Part extends Reflection.ModelProperty> = Path<[
  Questions.Certifications.Signer.name,
  Part
]>;

// The data only: how an applicant is shown it is `GrantsGovLobbyingLayout`, in layout.tsp.
/** Grants.gov Lobbying Form, Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "b67845f0-47e4-4d5d-a70e-a0a717f98165",
  xml: "mapping",
})
@Meta.form(#{ id: "grants-gov-lobbying", formName: "Grants.gov Lobbying Form" })
@GrantsGov.form(#{
  legacyFormId: 255,
  shortFormName: "GG_LobbyingForm",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0013",
  expirationDate: "2028-06-30",
})
@example(Examples.form, #{ title: "A research institute's certification" })
@Sgg.priority(
  Forms.SF424Regular.SF424,
  Forms.SF424Research.ResearchCover,
  Forms.SF424Mandatory.SF424Mandatory,
  Forms.SF424Short.SF424Short
)
model GrantsGovLobbying {
  @doc(Help.Applicant.name)
  @UI.label("Applicant's Organization")
  @UI.readOnly(When<GrantsGovLobbying.coverSheetHasOrgName>)
  @Populate.value(
    CoverSheetOrgName,
    When<GrantsGovLobbying.coverSheetHasOrgName>
  )
  organizationName: Questions.Organizations.OrgName;

  @UI.readOnly(
    SignerNamePart<Name.prefix>,
    When<GrantsGovLobbying.coverSheetHasOrgName>
  )
  @UI.readOnly(
    SignerNamePart<Name.firstName>,
    When<GrantsGovLobbying.coverSheetHasOrgName>
  )
  @UI.readOnly(
    SignerNamePart<Name.middleName>,
    When<GrantsGovLobbying.coverSheetHasOrgName>
  )
  @UI.readOnly(
    SignerNamePart<Name.lastName>,
    When<GrantsGovLobbying.coverSheetHasOrgName>
  )
  @UI.readOnly(
    SignerNamePart<Name.suffix>,
    When<GrantsGovLobbying.coverSheetHasOrgName>
  )
  @Populate.value(
    Questions.Certifications.Signer.name,
    CoverSheetSignerName,
    When<GrantsGovLobbying.coverSheetHasOrgName>
  )
  @UI.readOnly(
    Questions.Certifications.Signer.title,
    When<GrantsGovLobbying.coverSheetHasOrgName>
  )
  @Populate.value(
    Questions.Certifications.Signer.title,
    CoverSheetSignerTitle,
    When<GrantsGovLobbying.coverSheetHasOrgName>
  )
  signer: Questions.Certifications.Signer;

  /** Whether the SF-424, R&R, Mandatory, or Short cover sheet has the applicant's legal name. */
  @Populate.value(Exists<CoverSheetOrgName>)
  coverSheetHasOrgName?: boolean;
}
