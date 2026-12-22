import "#questions/organization/index.tsp";

import "./prefill-help.tsp";

/**
 * The common model: one model of an application's answers that every source form maps into,
 * so a form can copy an answer from whichever source form the application has.
 */
namespace CommonModel;

/** The answers that forms copy from each other, grouped by what they describe. */
model Proposal {
  applicant?: Applicant;
  project?: Project;
}

/** The applicant. */
model Applicant {
  organization?: ApplicantOrganization;
}

/** The applicant's organization. */
model ApplicantOrganization {
  /** The applicant's legal name. */
  name?: Questions.Organizations.OrgName;
}

/** The project the application proposes. */
model Project {
  /** The project's descriptive title. */
  title?: string;
}
