import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#forms/sf424/form.tsp";
import "#forms/sf424-mandatory/form.tsp";
import "#forms/sf424-short/form.tsp";
import "#questions/certification/signer.tsp";
import "#questions/organization/index.tsp";

import "./examples.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.SF424D;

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

// The data only: how an applicant is shown it is `SF424DLayout`, in layout.tsp.
/** Assurances for Construction Programs (SF-424D), Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "377efe51-ed5e-4809-be48-a959b2cc8f7f",
  xml: "mapping",
})
@Meta.form(#{
  id: "sf424d",
  formName: "Assurances for Construction Programs (SF-424D)",
})
@GrantsGov.form(#{
  legacyFormId: 238,
  shortFormName: "SF424D",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0009",
  expirationDate: "2028-06-30",
})
@example(
  Examples.form,
  #{ title: "A water authority's construction assurances" }
)
@Sgg.priority(
  Forms.SF424Regular.SF424,
  Forms.SF424Mandatory.SF424Mandatory,
  Forms.SF424Short.SF424Short
)
model SF424D {
  @doc(Help.Applicant.name)
  @UI.label("Applicant Organization")
  @UI.readOnly(When<SF424D.coverSheetHasOrgName>)
  @Populate.value(CoverSheetOrgName, When<SF424D.coverSheetHasOrgName>)
  organizationName: Questions.Organizations.OrgName;

  @UI.readOnly(
    Questions.Certifications.AssuranceSigner.title,
    When<SF424D.coverSheetHasOrgName>
  )
  @Populate.value(
    Questions.Certifications.AssuranceSigner.title,
    CoverSheetSignerTitle,
    When<SF424D.coverSheetHasOrgName>
  )
  signer: Questions.Certifications.AssuranceSigner;

  /** Whether the SF-424, Mandatory, or Short cover sheet has the applicant's legal name. */
  @Populate.value(Exists<CoverSheetOrgName>)
  coverSheetHasOrgName?: boolean;
}
