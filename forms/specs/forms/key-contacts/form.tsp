import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/organization/index.tsp";
import "#forms/sf424/form.tsp";
import "#forms/sf424-r-r/form.tsp";
import "#forms/sf424-mandatory/form.tsp";
import "#forms/sf424-short/form.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.KeyContacts;

alias Sources = Population.Sources;
alias CoverSheetOrgName = Path<[
  Sources.common,
  Proposal.applicant,
  Applicant.organization,
  ApplicantOrganization.name
]>;

/** KEY CONTACTS, Grants.gov version 2.0. */
@Meta.form(#{ id: "key-contacts", formName: "KEY CONTACTS" })
@Sgg.sync(#{
  formType: "KeyContacts",
  instructions: "b3ce463f-1f42-4444-90c6-1f1d2c39ad83",
  xml: "mapping",
})
@GrantsGov.form(#{
  legacyFormId: 683,
  shortFormName: "Key_Contacts",
  formVersion: "2.0",
  agencyCode: "SGG",
  ombNumber: "4040-0010",
  expirationDate: "2029-08-31",
})
@example(Examples.form)
@Sgg.priority(
  Forms.SF424Regular.SF424,
  Forms.SF424Research.ResearchCover,
  Forms.SF424Mandatory.SF424Mandatory,
  Forms.SF424Short.SF424Short
)
model KeyContacts {
  /** Enter the legal name of the applicant that will undertake the assistance activity. This field is required. */
  @UI.label("Applicant Organization Name")
  @UI.readOnly(When<KeyContacts.coverSheetHasOrgName>)
  @Populate.value(CoverSheetOrgName, When<KeyContacts.coverSheetHasOrgName>)
  applicantOrganizationName: Questions.Organizations.OrgName;

  /** Enter between 1 and 4 key contacts and their role on the project. */
  @UI.label("Key Contacts")
  @minItems(1)
  @maxItems(4)
  @UI.widget(Rendering.Widget.CollapsibleFieldList)
  keyContacts: Forms.KeyContacts.KeyContact[];

  /** Whether the SF-424, R&R, Mandatory, or Short cover sheet has the applicant's legal name. */
  @Populate.value(Exists<CoverSheetOrgName>)
  coverSheetHasOrgName?: boolean;
}
