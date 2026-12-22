import "simpler-forms";

import "#mapping/targets.tsp";

import "./form.tsp";

using SimplerForms;

namespace Common.SF424Research;

alias commonModel = Mappings.Target.commonModel;
alias F = Forms.SF424Research;

/** SF-424 R&R's answers in the common model. */
@Mapping.for(commonModel, F.ResearchCover)
model ResearchCover {
  @Mapping.from(F.ResearchCover.applicant)
  applicant?: Applicant;

  @Mapping.from(F.ResearchCover.project)
  project?: Project;
}

model Applicant {
  @Mapping.from(F.ResearchApplicant.organization)
  organization?: ApplicantOrganization;
}

model ApplicantOrganization {
  @Mapping.from(F.ResearchOrganization.name)
  name?: string;
}

model Project {
  @Mapping.from(F.ResearchProject.title)
  title?: string;
}
