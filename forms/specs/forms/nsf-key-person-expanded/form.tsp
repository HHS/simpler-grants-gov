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

namespace Forms.NSFKeyPersonExpanded;

alias Sources = Population.Sources;

/** A field of the PD/PI on the SF-424 R&R. */
alias ProjectDirector<Field extends Reflection.ModelProperty> = Path<[
  Sources.common,
  Proposal.contacts,
  Contacts.projectDirector,
  Field
]>;

// The data only: how an applicant is shown it is in layout.tsp.
/** NSF Senior/Key Person Profile (Expanded), Grants.gov version 3.3. */
@Sgg.sync(#{
  instructions: "bf8931e8-9209-4267-affd-6e86fbeaf421",
  xml: "mapping",
})
@Meta.form(#{
  id: "nsf-key-person-expanded",
  formName: "NSF Senior/Key Person Profile (Expanded)",
})
@GrantsGov.form(#{
  legacyFormId: 828,
  shortFormName: "NSF_KeyPersonExpanded",
  formVersion: "3.3",
  agencyCode: "SGG",
  ombNumber: "3145-0058",
  expirationDate: "2026-11-30",
})
@example(Examples.form)
@Sgg.priority(Forms.SF424Research.ResearchCover)
model NSFKeyPersonExpanded {
  @UI.readOnly(NSFPrincipalInvestigatorProfile.name)
  @Populate.value(
    NSFPrincipalInvestigatorProfile.name,
    ProjectDirector<Contact.name>
  )
  @UI.readOnly(NSFPrincipalInvestigatorProfile.title)
  @Populate.value(
    NSFPrincipalInvestigatorProfile.title,
    ProjectDirector<Contact.title>
  )
  @UI.readOnly(NSFPrincipalInvestigatorProfile.address)
  @Populate.value(
    NSFPrincipalInvestigatorProfile.address,
    ProjectDirector<Contact.address>
  )
  @UI.readOnly(NSFPrincipalInvestigatorProfile.phone)
  @Populate.value(
    NSFPrincipalInvestigatorProfile.phone,
    ProjectDirector<Contact.phone>
  )
  @UI.readOnly(NSFPrincipalInvestigatorProfile.fax)
  @Populate.value(
    NSFPrincipalInvestigatorProfile.fax,
    ProjectDirector<Contact.fax>
  )
  @UI.readOnly(NSFPrincipalInvestigatorProfile.email)
  @Populate.value(
    NSFPrincipalInvestigatorProfile.email,
    ProjectDirector<Contact.email>
  )
  @UI.readOnly(NSFPrincipalInvestigatorProfile.organizationName)
  @Populate.value(
    NSFPrincipalInvestigatorProfile.organizationName,
    Path<[
      Sources.common,
      Proposal.contacts,
      Contacts.projectDirector,
      Contact.organization,
      ContactOrganization.name
    ]>
  )
  @UI.readOnly(NSFPrincipalInvestigatorProfile.department)
  @Populate.value(
    NSFPrincipalInvestigatorProfile.department,
    Path<[
      Sources.common,
      Proposal.contacts,
      Contacts.projectDirector,
      Contact.organization,
      ContactOrganization.department
    ]>
  )
  @UI.readOnly(NSFPrincipalInvestigatorProfile.division)
  @Populate.value(
    NSFPrincipalInvestigatorProfile.division,
    Path<[
      Sources.common,
      Proposal.contacts,
      Contacts.projectDirector,
      Contact.organization,
      ContactOrganization.division
    ]>
  )
  principalInvestigator: NSFPrincipalInvestigatorProfile;

  @maxItems(99)
  @UI.widget(Rendering.Widget.CollapsibleFieldList)
  seniorKeyPersons?: NSFSeniorKeyPersonProfile[];

  additionalProfiles?: Questions.Research.AdditionalProfiles;
  additionalBiographicalSketches?: Questions.Research.AdditionalBiographicalSketches;
  additionalCurrentPendingSupport?: Questions.Research.AdditionalCurrentPendingSupport;
  additionalCollaborators?: Questions.Research.AdditionalCollaborators;
  additionalSynergisticActivities?: Questions.Research.AdditionalSynergisticActivities;
}
