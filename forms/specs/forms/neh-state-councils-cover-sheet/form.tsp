import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;

namespace Forms.NEHStateCouncils;

// The data only: how an applicant is shown it is `NEHStateCouncilsLayout`, in layout.tsp.
/** Supplementary Cover Sheet for NEH State Councils, Grants.gov version 1.0. */
@Sgg.sync(#{
  instructions: "aedb4995-18ef-4305-bcaa-04adbdc97e86",
  xml: "mapping",
})
@Meta.form(#{
  id: "neh-state-councils-cover-sheet",
  formName: "Supplementary Cover Sheet for NEH State Councils",
})
@GrantsGov.form(#{
  legacyFormId: 518,
  shortFormName: "SupplementaryCoverSheetforNEHStateCouncils",
  formVersion: "1.0",
  agencyCode: "SGG",
  ombNumber: "3136-0134",
  expirationDate: "2027-10-31",
})
@example(Examples.newApplication, #{ title: "New application" })
@example(Examples.supplement, #{ title: "Supplement with three fields" })
model NEHStateCouncilsCoverSheet {
  contacts: NEHContacts;
  applicant: NEHApplicant;
  application: NEHApplication;
  classification: NEHClassification;
}
