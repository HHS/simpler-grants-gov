import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.PHSAssignmentRequest;

// =============================================================================
// FORM LAYOUT
// =============================================================================

// One section per part of the paper form, each with its own instructions.
@UI.layout(PHSAssignmentRequest)
model PHSAssignmentRequestLayout {
  /**
   * Verify your suggested awarding component(s) (e.g., NIH Institute/Center) participate(s) in the Funding Opportunity. Use the link below to identify the appropriate short abbreviation (e.g., "NCI" for National Cancer Institute) and enter it below. All requests will be considered; however, assignment requests cannot always be honored. Suggestions must be listed in the "Components of Participating Organizations" of the NOFO, or R&R Cover Form Box 4B must list an appropriate Notice of Special Interest.
   *
   * Information about Awarding Component can be found here: [https://grants.nih.gov/grants/phs_assignment_information.htm#AwardingComponents](https://grants.nih.gov/grants/phs_assignment_information.htm#AwardingComponents)
   */
  @UI.label("Awarding Component Assignment Suggestions (optional)")
  awardingComponents: {
    awardingComponents: PHSAssignmentRequest.awardingComponents;
  };

  /**
   * Enter the short study section code in the box below. Remove all hyphens, parentheses, and spaces. For example, enter "AIRT" to suggest study section "Anti-Infective Resistance and Targets", or BP10 to suggest "Small Business: Biobehavioral Processes – BP (10)". All requests will be considered; however, assignment suggestions cannot always be honored.
   *
   * Information about Study Sections can be found here: [https://grants.nih.gov/grants/phs_assignment_information.htm#StudySection](https://grants.nih.gov/grants/phs_assignment_information.htm#StudySection)
   */
  @UI.label("Study Section Assignment Suggestions (optional)")
  studySections: {
    studySections: PHSAssignmentRequest.studySections;
  };

  @UI.label("Rationale for assignment suggestions (optional)")
  rationale: {
    rationale: PHSAssignmentRequest.rationale;
  };

  /** Do not provide names of individuals. Each entry is limited to 40 characters. */
  @UI.label("Identify scientific areas of expertise needed to review your application (optional)")
  expertise: {
    expertise: PHSAssignmentRequest.expertise;
  };

  @UI.label("List individuals who should not review your application and why (optional)")
  reviewersToAvoid: {
    reviewersToAvoid: PHSAssignmentRequest.reviewersToAvoid;
  };
}
