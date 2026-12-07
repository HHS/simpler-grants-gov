import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;

namespace Forms.NEHInstitutionalProfile;

// The data only: how an applicant is shown it is `NEHInstitutionalProfileLayout`, in layout.tsp.
/** NEH Institutional Profile, Grants.gov version 1.0. */
@Meta.form(#{
  id: "neh-institutional-profile",
  formName: "NEH Institutional Profile",
})
@GrantsGov.form(#{
  legacyFormId: 417,
  shortFormName: "NEHInstitutionalProfile",
  formVersion: "1.0",
  agencyCode: "SGG",
  ombNumber: "3136-0134",
  expirationDate: "2027-10-31",
})
@Sgg.sync(#{
  instructions: "538fd63e-3193-49d7-a29a-841e167e12de",
  xml: "mapping",
})
@example(Examples.smallMuseum, #{ title: "First application to NEH" })
@example(Examples.university, #{ title: "Returning applicant" })
model NEHInstitutionalProfile {
  profile: NEHProfile;

  // The DAT asks two checkboxes, and checks the second whenever the first is checked. One
  // choice states the same thing, and the XML mapping writes both answers from it.
  /** Indicate whether this application is the organization's first to NEH, or to this NEH program. */
  @UI.label("6. Previous Applications: Indicate whether you have applied for NEH grants in the past.")
  @UI.widget(Rendering.Widget.Radio)
  previousApplications?: NEHPreviousApplications;
}
