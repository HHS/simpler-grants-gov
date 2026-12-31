import "simpler-forms";

import "#common-model/mappings.tsp";
import "#mapping/targets.tsp";

import "./form.tsp";

using SimplerForms;

namespace Common.SF424Short;

alias commonModel = Mappings.Target.commonModel;
alias F = Forms.SF424Short;

/** SF-424 Short's answers in the common model. */
@Mapping.for(commonModel, F.SF424Short)
model SF424Short {
  @Mapping.from(F.SF424Short.applicant)
  applicant?: Applicant;

  @Mapping.from(F.SF424Short.project)
  project?: Project;

  @Mapping.from(F.SF424Short.contacts)
  contacts?: Contacts;
}

model Applicant {
  @Mapping.from(F.ShortApplicant.organization)
  organization?: ApplicantOrganization;

  @Mapping.from(
    Item<Path<[F.ShortApplicant.type, F.ShortApplicantType.codes]>, 0>
  )
  type?: string;
}

model ApplicantOrganization {
  @Mapping.from(F.ShortOrganization.name)
  name?: string;
}

model Project {
  @Mapping.from(F.ShortProject.title)
  title?: string;
}

model Contacts {
  @Mapping.from(F.ShortContacts.authorizedRepresentative)
  authorizedRepresentative?: Contact;
}

model Contact {
  @Mapping.from(F.ShortRepresentative.name)
  name?: Common.Name;

  @Mapping.from(F.ShortRepresentative.title)
  title?: string;
}
