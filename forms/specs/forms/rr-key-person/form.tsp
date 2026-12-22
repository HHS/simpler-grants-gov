import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#forms/sf424-r-r/form.tsp";
import "#questions/research/index.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.RRKeyPerson;

alias Sources = Population.Sources;

/** A field of the PD/PI on the SF-424 R&R. */
alias ProjectDirector<Field extends Reflection.ModelProperty> = Path<[
  Sources.common,
  Proposal.contacts,
  Contacts.projectDirector,
  Field
]>;

// The data only: how an applicant is shown it is in layout.tsp.
/** Research & Related Senior/Key Person Profile, Grants.gov version 3.0. */
@Sgg.sync(#{
  instructions: "8bcde1bd-0e2d-4ba8-a2e2-11d9ea2c21e3",
  xml: "mapping",
})
@Meta.form(#{
  id: "rr-key-person",
  formName: "RESEARCH & RELATED Senior/Key Person Profile",
})
@GrantsGov.form(#{
  legacyFormId: 772,
  shortFormName: "RR_KeyPerson",
  formVersion: "3.0",
  agencyCode: "SGG",
  ombNumber: "4040-0001",
  expirationDate: "2029-01-31",
})
@example(Examples.form)
@Sgg.priority(Forms.SF424Research.ResearchCover)
model RRKeyPerson {
  @UI.readOnly(RRKeyPersonProfile.name)
  @Populate.value(RRKeyPersonProfile.name, ProjectDirector<Contact.name>)
  @UI.readOnly(RRKeyPersonProfile.title)
  @Populate.value(RRKeyPersonProfile.title, ProjectDirector<Contact.title>)
  @UI.readOnly(RRKeyPersonProfile.address)
  @Populate.value(RRKeyPersonProfile.address, ProjectDirector<Contact.address>)
  @UI.readOnly(RRKeyPersonProfile.phone)
  @Populate.value(RRKeyPersonProfile.phone, ProjectDirector<Contact.phone>)
  @UI.readOnly(RRKeyPersonProfile.fax)
  @Populate.value(RRKeyPersonProfile.fax, ProjectDirector<Contact.fax>)
  @UI.readOnly(RRKeyPersonProfile.email)
  @Populate.value(RRKeyPersonProfile.email, ProjectDirector<Contact.email>)
  @UI.readOnly(RRKeyPersonProfile.organizationName)
  @Populate.value(
    RRKeyPersonProfile.organizationName,
    Path<[
      Sources.common,
      Proposal.contacts,
      Contacts.projectDirector,
      Contact.organization,
      ContactOrganization.name
    ]>
  )
  @UI.readOnly(RRKeyPersonProfile.department)
  @Populate.value(
    RRKeyPersonProfile.department,
    Path<[
      Sources.common,
      Proposal.contacts,
      Contacts.projectDirector,
      Contact.organization,
      ContactOrganization.department
    ]>
  )
  @UI.readOnly(RRKeyPersonProfile.division)
  @Populate.value(
    RRKeyPersonProfile.division,
    Path<[
      Sources.common,
      Proposal.contacts,
      Contacts.projectDirector,
      Contact.organization,
      ContactOrganization.division
    ]>
  )
  principalInvestigator: RRKeyPersonProfile;

  @maxItems(7)
  @UI.widget(Rendering.Widget.CollapsibleFieldList)
  seniorKeyPersons?: RRKeyPersonProfile[];

  additionalProfiles?: Questions.Research.AdditionalProfiles;
  additionalBiographicalSketches?: Questions.Research.AdditionalBiographicalSketches;
  additionalCurrentPendingSupport?: Questions.Research.AdditionalCurrentPendingSupport;
}
