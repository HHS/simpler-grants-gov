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
    applicationType: NEHApplication.applicationType;
    priorAwardNumber: NEHApplication.priorAwardNumber;
    @UI.flatten classification: NEHStateCouncilsCoverSheet.classification;
  };

  /**
   * The Office of Management and Budget (OMB) requires federal agencies to supply information on the time needed to complete forms and also to invite comments on the paperwork burden. NEH estimates that on average it takes 10 minutes to complete this form. This estimate includes time for reviewing instructions; researching, gathering, and maintaining the information needed; and completing and reviewing the form. You may send any comments regarding the estimated completion time or any other aspect of this application, including suggestions for reducing the completion time, to the PRA Officer at [pra\@neh.gov](mailto:pra\@neh.gov). According to the Paperwork Reduction Act of 1995, no persons are required to respond to a collection of information unless it displays a valid OMB number.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
