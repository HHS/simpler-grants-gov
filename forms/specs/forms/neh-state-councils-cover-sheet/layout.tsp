import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.NEHStateCouncils;

// =============================================================================
// FORM LAYOUT
// =============================================================================

// One section per numbered paper item, in DAT order.
@UI.layout(NEHStateCouncilsCoverSheet)
model NEHStateCouncilsLayout {
  @UI.label("1. Project Director")
  @UI.field(NEHStateCouncilsCoverSheet.contacts)
  contacts: {
    @UI.flatten
    @UI.field(NEHContacts.projectDirector)
    projectDirector: {
      fieldOfStudy: NEHProjectDirector.fieldOfStudy;
    };
  };

  @UI.label("2. Institution Information")
  @UI.field(NEHStateCouncilsCoverSheet.applicant)
  applicant: {
    type: NEHApplicant.type;
  };

  @UI.label("3. Application Information")
  @UI.field(NEHStateCouncilsCoverSheet.application)
  application: {
    type: NEHApplication.type;
    priorAwardNumber: NEHApplication.priorAwardNumber;
    @UI.flatten classification: NEHStateCouncilsCoverSheet.classification;
  };
}
