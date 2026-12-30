import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#forms/sf424/form.tsp";
import "#forms/sf424-mandatory/form.tsp";
import "#questions/certification/signer.tsp";
import "#questions/organization/index.tsp";

import "./examples.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.SF424DMandatory;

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

// The data only: how an applicant is shown it is `SF424DMandatoryLayout`, in layout.tsp.
/** Assurances for Construction Programs (SF-424D - Mandatory), Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "efc0f2ca-7085-48ce-ad90-224db88cf500",
  xml: "mapping",
})
@Meta.form(#{
  id: "sf424d-mandatory",
  formName: "Assurances for Construction Programs (SF-424D - Mandatory)",
})
@GrantsGov.form(#{
  legacyFormId: 329,
  shortFormName: "Mandatory_SF424D",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0009",
  expirationDate: "2028-06-30",
})
@example(
  Examples.form,
  #{ title: "A transit district's construction assurances" }
)
@Sgg.priority(Forms.SF424Regular.SF424, Forms.SF424Mandatory.SF424Mandatory)
model SF424DMandatory {
  @doc(Help.Applicant.name)
  @UI.label("Applicant Organization")
  @UI.readOnly(When<SF424DMandatory.coverSheetHasOrgName>)
  @Populate.value(CoverSheetOrgName, When<SF424DMandatory.coverSheetHasOrgName>)
  organizationName: Questions.Organizations.OrgName;

  @UI.readOnly(
    Questions.Certifications.AssuranceSigner.title,
    When<SF424DMandatory.coverSheetHasOrgName>
  )
  @Populate.value(
    Questions.Certifications.AssuranceSigner.title,
    CoverSheetSignerTitle,
    When<SF424DMandatory.coverSheetHasOrgName>
  )
  signer: Questions.Certifications.AssuranceSigner;

  /** Whether the SF-424 or Mandatory cover sheet has the applicant's legal name. */
  @Populate.value(Exists<CoverSheetOrgName>)
  coverSheetHasOrgName?: boolean;
}
