import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#forms/sf424-short/form.tsp";
import "#questions/organization/index.tsp";
import "#questions/certification/index.tsp";

import "./examples.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.LaborStandards;

alias Sources = Population.Sources;
alias Help = PrefillHelp.Editable;
alias CoverSheetOrgName = Path<[
  Sources.common,
  Proposal.applicant,
  Applicant.organization,
  ApplicantOrganization.name
]>;

// The data only: how an applicant is shown it is `LaborStandardsLayout`, in layout.tsp.
/** ASSURANCES AS TO LABOR STANDARDS, Grants.gov version 1.0. */
@Sgg.sync(#{
  instructions: "993922cc-2b42-4238-8232-562a4d90d5ae",
  xml: "mapping",
})
@Meta.form(#{
  id: "labor-standards",
  formName: "ASSURANCES AS TO LABOR STANDARDS",
})
@GrantsGov.form(#{
  legacyFormId: 700,
  shortFormName: "NEH_Labor_Standards",
  formVersion: "1.0",
  agencyCode: "SGG",
  ombNumber: "3136-0134",
  expirationDate: "2027-10-31",
})
@example(Examples.form, #{ title: "A university's assurances" })
@Sgg.priority(Forms.SF424Short.SF424Short)
model LaborStandards {
  @doc(Help.Applicant.name)
  @UI.label("Institution Name")
  @UI.readOnly(When<LaborStandards.coverSheetHasOrgName>)
  @Populate.value(CoverSheetOrgName, When<LaborStandards.coverSheetHasOrgName>)
  organizationName: Questions.Organizations.OrgName;

  /** Completed by Grants.gov upon submission. */
  @UI.label("Signature of Institutional Grants Administrator or AOR")
  @UI.readOnly
  @Sgg.postPopulate(Sgg.PostPopulationRule.signature)
  signature?: Questions.Certifications.Signature;

  /** Completed by Grants.gov upon submission. */
  @UI.label("Date")
  @UI.readOnly
  @Sgg.postPopulate(Sgg.PostPopulationRule.currentDate)
  dateSigned?: Questions.Certifications.DateSigned;

  /** Whether the SF-424 Short cover sheet has the applicant's legal name. */
  @Populate.value(Exists<CoverSheetOrgName>)
  coverSheetHasOrgName?: boolean;
}
