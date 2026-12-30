import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#forms/sf424/form.tsp";
import "#forms/sf424-r-r/form.tsp";
import "#questions/organization/index.tsp";
import "#questions/project/index.tsp";
import "#questions/certification/signer.tsp";

import "./examples.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.AD1047;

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

// The data only: how an applicant is shown it is `AD1047Layout`, in layout.tsp.
/** USDA AD-1047, Grants.gov version 1.0. */
@Meta.form(#{ id: "usda-ad-1047", formName: "USDA AD-1047" })
@GrantsGov.form(#{
  legacyFormId: 545,
  shortFormName: "AD_1047",
  formVersion: "1.0",
  agencyCode: "SGG",
  ombNumber: "0505-0027",
  expirationDate: "2025-09-30",
})
@example(Examples.form, #{ title: "A university's certification" })
@Sgg.priority(Forms.SF424Regular.SF424, Forms.SF424Research.ResearchCover)
model AD1047 {
  @doc(Help.Applicant.name)
  @UI.readOnly(When<AD1047.coverSheetHasOrgName>)
  @Populate.value(CoverSheetOrgName, When<AD1047.coverSheetHasOrgName>)
  organizationName: Questions.Organizations.OrgName;

  // Ask for the PR/Award Number or Project Name in one field.
  /** Enter the PR/Award Number or Project Name. */
  @UI.label("PR/Award Number or Project Name")
  projectName: Questions.Projects.ProjectName;

  @UI.readOnly(SignerNamePart<Name.prefix>, When<AD1047.coverSheetHasOrgName>)
  @UI.readOnly(
    SignerNamePart<Name.firstName>,
    When<AD1047.coverSheetHasOrgName>
  )
  @UI.readOnly(
    SignerNamePart<Name.middleName>,
    When<AD1047.coverSheetHasOrgName>
  )
  @UI.readOnly(SignerNamePart<Name.lastName>, When<AD1047.coverSheetHasOrgName>)
  @UI.readOnly(SignerNamePart<Name.suffix>, When<AD1047.coverSheetHasOrgName>)
  @Populate.value(
    Questions.Certifications.Signer.name,
    CoverSheetSignerName,
    When<AD1047.coverSheetHasOrgName>
  )
  @UI.readOnly(
    Questions.Certifications.Signer.title,
    When<AD1047.coverSheetHasOrgName>
  )
  @Populate.value(
    Questions.Certifications.Signer.title,
    CoverSheetSignerTitle,
    When<AD1047.coverSheetHasOrgName>
  )
  signer: Questions.Certifications.Signer;

  /** Whether the SF-424 or R&R cover sheet has the applicant's legal name. */
  @Populate.value(Exists<CoverSheetOrgName>)
  coverSheetHasOrgName?: boolean;
}
