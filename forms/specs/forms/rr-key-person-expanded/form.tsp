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

namespace Forms.RRKeyPersonExpanded;

alias Sources = Population.Sources;

/** A field of the PD/PI on the SF-424 R&R. */
alias ProjectDirector<Field extends Reflection.ModelProperty> = Path<[
  Sources.common,
  Proposal.contacts,
  Contacts.projectDirector,
  Field
]>;

// The data only: how an applicant is shown it is in layout.tsp.
/** Research and Related Senior/Key Person Profile (Expanded), Grants.gov version 4.0. */
@Sgg.sync(#{
  instructions: "1d401f82-c91c-4c7f-9227-183434f69ebd",
  xml: "mapping",
})
@Meta.form(#{
  id: "rr-key-person-expanded",
  formName: "RESEARCH & RELATED Senior/Key Person Profile (Expanded)",
})
@GrantsGov.form(#{
  legacyFormId: 774,
  shortFormName: "RR_KeyPersonExpanded",
  formVersion: "4.0",
  agencyCode: "SGG",
  ombNumber: "4040-0001",
  expirationDate: "2029-01-31",
})
@example(Examples.form)
@Sgg.priority(Forms.SF424Research.ResearchCover)
model RRKeyPersonExpanded {
  // The XSD makes every sketch optional; the form requires the PD/PI's, as the DAT does.
  @Validation.required(RRExpandedKeyPersonProfile.biographicalSketch)
  @UI.readOnly(RRExpandedKeyPersonProfile.name)
  @Populate.value(
    RRExpandedKeyPersonProfile.name,
    ProjectDirector<Contact.name>
  )
  @UI.readOnly(RRExpandedKeyPersonProfile.title)
  @Populate.value(
    RRExpandedKeyPersonProfile.title,
    ProjectDirector<Contact.title>
  )
  @UI.readOnly(RRExpandedKeyPersonProfile.address)
  @Populate.value(
    RRExpandedKeyPersonProfile.address,
    ProjectDirector<Contact.address>
  )
  @UI.readOnly(RRExpandedKeyPersonProfile.phone)
  @Populate.value(
    RRExpandedKeyPersonProfile.phone,
    ProjectDirector<Contact.phone>
  )
  @UI.readOnly(RRExpandedKeyPersonProfile.fax)
  @Populate.value(RRExpandedKeyPersonProfile.fax, ProjectDirector<Contact.fax>)
  @UI.readOnly(RRExpandedKeyPersonProfile.email)
  @Populate.value(
    RRExpandedKeyPersonProfile.email,
    ProjectDirector<Contact.email>
  )
  @UI.readOnly(RRExpandedKeyPersonProfile.organizationName)
  @Populate.value(
    RRExpandedKeyPersonProfile.organizationName,
    Path<[
      Sources.common,
      Proposal.contacts,
      Contacts.projectDirector,
      Contact.organization,
      ContactOrganization.name
    ]>
  )
  @UI.readOnly(RRExpandedKeyPersonProfile.department)
  @Populate.value(
    RRExpandedKeyPersonProfile.department,
    Path<[
      Sources.common,
      Proposal.contacts,
      Contacts.projectDirector,
      Contact.organization,
      ContactOrganization.department
    ]>
  )
  @UI.readOnly(RRExpandedKeyPersonProfile.division)
  @Populate.value(
    RRExpandedKeyPersonProfile.division,
    Path<[
      Sources.common,
      Proposal.contacts,
      Contacts.projectDirector,
      Contact.organization,
      ContactOrganization.division
    ]>
  )
  principalInvestigator: RRExpandedKeyPersonProfile;

  @maxItems(99)
  @UI.widget(Rendering.Widget.CollapsibleFieldList)
  seniorKeyPersons?: RRExpandedKeyPersonProfile[];

  additionalProfiles?: Questions.Research.AdditionalProfiles;
  additionalBiographicalSketches?: Questions.Research.AdditionalBiographicalSketches;
  additionalCurrentPendingSupport?: Questions.Research.AdditionalCurrentPendingSupport;
}
