import "simpler-forms";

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
}

model Applicant {
  @Mapping.from(F.ShortApplicant.organization)
  organization?: ApplicantOrganization;
}

model ApplicantOrganization {
  @Mapping.from(F.ShortOrganization.name)
  name?: string;
}

model Project {
  @Mapping.from(F.ShortProject.title)
  title?: string;
}
