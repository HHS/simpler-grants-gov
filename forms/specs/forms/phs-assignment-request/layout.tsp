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
  expertiseAreas: {
    expertiseAreas: PHSAssignmentRequest.expertiseAreas;
  };

  @UI.label("List individuals who should not review your application and why (optional)")
  reviewersToAvoid: {
    reviewersToAvoid: PHSAssignmentRequest.reviewersToAvoid;
  };

  /**
   * Public reporting burden for this collection of information is estimated to average 30 minutes per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information. An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information unless it displays a currently valid OMB control number. Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden, to: NIH, Project Clearance Branch, 6705 Rockledge Drive, MSC 7974, Bethesda, MD 20892-7974, ATTN: PRA (0925-0001). Do not return the completed form to this address.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
