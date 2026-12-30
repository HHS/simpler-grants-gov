import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#forms/sf424/form.tsp";
import "#forms/sf424-r-r/form.tsp";
import "#forms/sf424-mandatory/form.tsp";
import "#forms/sf424-short/form.tsp";
import "#questions/certification/signer.tsp";
import "#questions/organization/index.tsp";

import "./examples.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.SF424B;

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

// The data only: how an applicant is shown it is `SF424BLayout`, in layout.tsp.
/** Assurances for Non-Construction Programs (SF-424B), Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "4f42d284-81b7-4e4c-8df0-b93967bc645a",
  xml: "mapping",
})
@Meta.form(#{
  id: "sf424b",
  formName: "Assurances for Non-Construction Programs (SF-424B)",
})
@GrantsGov.form(#{
  legacyFormId: 240,
  shortFormName: "SF424B",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0007",
  expirationDate: "2028-07-31",
})
@example(Examples.form, #{ title: "A university's assurances" })
@Sgg.priority(
  Forms.SF424Regular.SF424,
  Forms.SF424Research.ResearchCover,
  Forms.SF424Mandatory.SF424Mandatory,
  Forms.SF424Short.SF424Short
)
model SF424B {
  @doc(Help.Applicant.name)
  @UI.label("Applicant Organization")
  @UI.readOnly(When<SF424B.coverSheetHasOrgName>)
  @Populate.value(CoverSheetOrgName, When<SF424B.coverSheetHasOrgName>)
  organizationName: Questions.Organizations.OrgName;

  @UI.readOnly(
    Questions.Certifications.AssuranceSigner.title,
    When<SF424B.coverSheetHasOrgName>
  )
  @Populate.value(
    Questions.Certifications.AssuranceSigner.title,
    CoverSheetSignerTitle,
    When<SF424B.coverSheetHasOrgName>
  )
  signer: Questions.Certifications.AssuranceSigner;

  /** Whether the SF-424, R&R, Mandatory, or Short cover sheet has the applicant's legal name. */
  @Populate.value(Exists<CoverSheetOrgName>)
  coverSheetHasOrgName?: boolean;
}
