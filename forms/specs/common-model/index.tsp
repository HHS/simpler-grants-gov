import "#questions/organization/index.tsp";
import "#questions/person/index.tsp";
import "#questions/types/address.tsp";

import "./prefill-help.tsp";

/**
 * The common model: one model of an application's answers that every source form maps into,
 * so a form can copy an answer from whichever source form the application has.
 */
namespace CommonModel;

/** The answers that forms copy from each other, grouped by what they describe. */
model Proposal {
  animalsUsed?: boolean;
  applicationType?: string;
  applicant?: Applicant;
  project?: Project;
  contacts?: Contacts;
}

/** The applicant. */
model Applicant {
  organization?: ApplicantOrganization;

  /** The applicant's type. A cover sheet that lists up to three types maps the first. */
  type?: Questions.Organizations.ApplicantType;
}

/** The applicant's organization. */
model ApplicantOrganization {
  /** The applicant's legal name. */
  name?: Questions.Organizations.OrgName;
}

/** The application's contacts, by role. */
model Contacts {
  /** The project director or principal investigator (PD/PI). */
  projectDirector?: Contact;

  /** The authorized representative (AOR). */
  authorizedRepresentative?: Contact;
}

/** A person, with the organization that they work for. */
model Contact {
  name?: Questions.People.PersonName;
  title?: string;
  organization?: ContactOrganization;
  address?: Questions.Types.Address;
  phone?: string;
  fax?: string;
  email?: string;
}

/** The organization that a contact works for. */
model ContactOrganization {
  name?: string;
  department?: string;
  division?: string;
}

/** The project the application proposes. */
model Project {
  /** The project's descriptive title. */
  title?: string;
}
