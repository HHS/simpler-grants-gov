import "simpler-forms";

import "#common-model/mappings.tsp";
import "#mapping/targets.tsp";

import "./form.tsp";

using SimplerForms;

namespace Common.SF424Regular;

alias commonModel = Mappings.Target.commonModel;
alias F = Forms.SF424Regular;

/** SF-424's answers in the common model. */
@Mapping.for(commonModel, F.SF424)
model SF424 {
  @Mapping.from(F.SF424.applicant)
  applicant?: Applicant;

  @Mapping.from(F.SF424.project)
  project?: Project;

  @Mapping.from(F.SF424.contacts)
  contacts?: Contacts;
}

model Applicant {
  @Mapping.from(F.SF424Applicant.organization)
  organization?: ApplicantOrganization;

  @Mapping.from(
    Item<Path<[F.SF424Applicant.type, F.SF424ApplicantType.codes]>, 0>
  )
  type?: string;
}

model ApplicantOrganization {
  @Mapping.from(F.SF424ApplicantOrganization.name)
  name?: string;
}

model Project {
  @Mapping.from(F.SF424Project.title)
  title?: string;
}

model Contacts {
  @Mapping.from(F.SF424Contacts.authorizedRepresentative)
  authorizedRepresentative?: Contact;
}

model Contact {
  @Mapping.from(F.SF424AuthorizedRepresentative.name)
  name?: Common.Name;

  @Mapping.from(F.SF424AuthorizedRepresentative.title)
  title?: string;
}
