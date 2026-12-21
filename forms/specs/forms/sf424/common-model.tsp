import "simpler-forms";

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
}

model Applicant {
  @Mapping.from(F.SF424Applicant.organization)
  organization?: ApplicantOrganization;
}

model ApplicantOrganization {
  @Mapping.from(F.SF424ApplicantOrganization.name)
  name?: string;
}

model Project {
  @Mapping.from(F.SF424Project.title)
  title?: string;
}
