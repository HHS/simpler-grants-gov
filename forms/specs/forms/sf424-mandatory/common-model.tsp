import "simpler-forms";

import "#common-model/mappings.tsp";
import "#mapping/targets.tsp";

import "./form.tsp";

using SimplerForms;

namespace Common.SF424Mandatory;

alias commonModel = Mappings.Target.commonModel;
alias F = Forms.SF424Mandatory;

/** SF-424 Mandatory's answers in the common model. */
@Mapping.for(commonModel, F.SF424Mandatory)
model SF424Mandatory {
  @Mapping.from(F.SF424Mandatory.applicant)
  applicant?: Applicant;

  @Mapping.from(F.SF424Mandatory.project)
  project?: Project;

  @Mapping.from(F.SF424Mandatory.contacts)
  contacts?: Contacts;
}

model Applicant {
  @Mapping.from(F.MandatoryApplicant.organization)
  organization?: ApplicantOrganization;

  @Mapping.from(
    Path<[F.MandatoryApplicant.type, F.MandatoryApplicantType.code]>
  )
  type?: string;
}

model ApplicantOrganization {
  @Mapping.from(F.MandatoryApplicantOrganization.name)
  name?: string;
}

model Project {
  @Mapping.from(F.MandatoryProject.title)
  title?: string;
}

model Contacts {
  @Mapping.from(F.MandatoryContacts.authorizedRepresentative)
  authorizedRepresentative?: Contact;
}

model Contact {
  @Mapping.from(F.MandatoryAuthorizedRepresentative.name)
  name?: Common.Name;

  @Mapping.from(F.MandatoryAuthorizedRepresentative.title)
  title?: string;
}
