import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/research/index.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;

namespace Forms.RRKeyPersonExpanded;

// The data only: how an applicant is shown it is in layout.tsp.
/** Research and Related Senior/Key Person Profile (Expanded), Grants.gov version 4.0. */
@Sgg.sync(#{
  instructions: "1d401f82-c91c-4c7f-9227-183434f69ebd",
  xml: "mapping",
})
@Meta.form(#{
  id: "rr-key-person-expanded",
  formName: "RESEARCH & RELATED Senior/Key Person Profile (Expanded)",
})
@GrantsGov.form(#{
  legacyFormId: 774,
  shortFormName: "RR_KeyPersonExpanded",
  formVersion: "4.0",
  agencyCode: "SGG",
  ombNumber: "4040-0001",
  expirationDate: "2029-01-31",
})
@example(Examples.form)
model RRKeyPersonExpanded {
  // The XSD makes every sketch optional; the form requires the PD/PI's, as the DAT does.
  @Validation.required(RRExpandedKeyPersonProfile.biographicalSketch)
  principalInvestigator: RRExpandedKeyPersonProfile;

  @maxItems(99)
  @UI.widget(Rendering.Widget.CollapsibleFieldList)
  seniorKeyPersons?: RRExpandedKeyPersonProfile[];

  additionalProfiles?: Questions.Research.AdditionalProfiles;
  additionalBiographicalSketches?: Questions.Research.AdditionalBiographicalSketches;
  additionalCurrentPendingSupport?: Questions.Research.AdditionalCurrentPendingSupport;
}
