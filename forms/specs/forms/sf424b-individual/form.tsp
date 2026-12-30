import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#forms/sf424/form.tsp";
import "#forms/sf424-r-r/form.tsp";
import "#forms/sf424-mandatory/form.tsp";
import "#questions/certification/signer.tsp";
import "#questions/organization/index.tsp";

import "./examples.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.SF424BIndividual;

alias Sources = Population.Sources;
alias Help = PrefillHelp.Editable;
alias CoverSheetOrgName = Path<[
  Sources.common,
  Proposal.applicant,
  Applicant.organization,
  ApplicantOrganization.name
]>;
alias CoverSheetSignerTitle = Path<[
  Sources.common,
  Proposal.contacts,
  Contacts.authorizedRepresentative,
  Contact.title
]>;

// The data only: how an applicant is shown it is `SF424BIndividualLayout`, in layout.tsp.
/** Assurances for Non-Construction Programs (SF-424B Individual), Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "88f8d0c3-29a1-48eb-9243-32530b77feef",
  xml: "mapping",
})
@Meta.form(#{
  id: "sf424b-individual",
  formName: "Assurances for Non-Construction Programs (SF-424B Individual)",
})
@GrantsGov.form(#{
  legacyFormId: 521,
  shortFormName: "Individual_SF424B",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0007",
  expirationDate: "2028-07-31",
})
@example(Examples.form, #{ title: "An individual applicant's assurances" })
@Sgg.priority(
  Forms.SF424Regular.SF424,
  Forms.SF424Research.ResearchCover,
  Forms.SF424Mandatory.SF424Mandatory
)
model SF424BIndividual {
  @doc(Help.Applicant.name)
  @UI.label("Applicant Name")
  @UI.readOnly(When<SF424BIndividual.coverSheetHasOrgName>)
  @Populate.value(
    CoverSheetOrgName,
    When<SF424BIndividual.coverSheetHasOrgName>
  )
  organizationName: Questions.Organizations.OrgName;

  @UI.readOnly(
    Questions.Certifications.AssuranceSigner.title,
    When<SF424BIndividual.coverSheetHasOrgName>
  )
  @Populate.value(
    Questions.Certifications.AssuranceSigner.title,
    CoverSheetSignerTitle,
    When<SF424BIndividual.coverSheetHasOrgName>
  )
  signer: Questions.Certifications.AssuranceSigner;

  /** Whether the SF-424, R&R, or Mandatory cover sheet has the applicant's legal name. */
  @Populate.value(Exists<CoverSheetOrgName>)
  coverSheetHasOrgName?: boolean;
}
