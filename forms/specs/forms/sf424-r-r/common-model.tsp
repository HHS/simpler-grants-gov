import "simpler-forms";

import "#common-model/mappings.tsp";
import "#mapping/targets.tsp";

import "./form.tsp";

using SimplerForms;

namespace Common.SF424Research;

alias commonModel = Mappings.Target.commonModel;
alias F = Forms.SF424Research;

/** SF-424 R&R's answers in the common model. */
@Mapping.for(commonModel, F.ResearchCover)
model ResearchCover {
  @Mapping.from(
    Path<[F.ResearchCover.application, F.ResearchApplication.applicationType]>
  )
  applicationType?: string;

  @Mapping.from(F.ResearchCover.applicant)
  applicant?: Applicant;

  @Mapping.from(F.ResearchCover.project)
  project?: Project;

  @Mapping.from(F.ResearchCover.contacts)
  contacts?: Contacts;
}

model Applicant {
  @Mapping.from(F.ResearchApplicant.organization)
  organization?: ApplicantOrganization;

  @Mapping.from(Path<[F.ResearchApplicant.type, F.ResearchApplicantType.code]>)
  type?: string;
}

model ApplicantOrganization {
  @Mapping.from(F.ResearchOrganization.name)
  name?: string;
}

model Contacts {
  @Mapping.from(F.ResearchContacts.projectDirector)
  projectDirector?: Contact;

  @Mapping.from(F.ResearchContacts.authorizedRepresentative)
  authorizedRepresentative?: Contact;
}

model Contact {
  @Mapping.from(F.ResearchContact.name)
  name?: Common.Name;

  @Mapping.from(F.ResearchContact.title)
  title?: string;

  @Mapping.from(F.ResearchContact.organization)
  organization?: ContactOrganization;

  @Mapping.from(F.ResearchContact.address)
  address?: Common.MailingAddress;

  @Mapping.from(F.ResearchContact.phone)
  phone?: string;

  @Mapping.from(F.ResearchContact.fax)
  fax?: string;

  @Mapping.from(F.ResearchContact.email)
  email?: string;
}

model ContactOrganization {
  @Mapping.from(F.ResearchPersonOrganization.name)
  name?: string;

  @Mapping.from(F.ResearchPersonOrganization.department)
  department?: string;

  @Mapping.from(F.ResearchPersonOrganization.division)
  division?: string;
}

model Project {
  @Mapping.from(F.ResearchProject.title)
  title?: string;
}
