import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.NEHInstitutionalProfile;

// =============================================================================
// FORM LAYOUT
// =============================================================================

@UI.layout(NEHInstitutionalProfile)
model NEHInstitutionalProfileLayout {
  /**
   * The National Endowment for the Humanities collects basic descriptive information about all applicants and their projects. The information below will help the agency comply with the Government Performance and Results Act (GPRA) and will be used to develop statistical profiles of the projects that it funds to report to Congress and the public. The institutional profile you provide references the grant applicant. If you are a parent organization, your responses should relate to your organization, not the group on whose behalf you are applying. If you are part of a larger organization, provide information for your institutional unit.
   */
  @UI.label("NEH Institutional Profile")
  profile: {
    @UI.flatten
    profile: NEHInstitutionalProfile.profile;

    previousApplications: NEHInstitutionalProfile.previousApplications;
  };

  /**
   * The Office of Management and Budget (OMB) requires federal agencies to supply information on the time needed to complete forms and also to invite comments on the paperwork burden. NEH estimates that on average it takes 15 minutes to complete this form. This estimate includes time for reviewing instructions; researching, gathering, and maintaining the information needed; and completing and reviewing the form. You may send any comments regarding the estimated completion time or any other aspect of this application, including suggestions for reducing the completion time, to the PRA Officer at [pra\@neh.gov](mailto:pra\@neh.gov). According to the Paperwork Reduction Act of 1995, no persons are required to respond to a collection of information unless it displays a valid OMB number.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
