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
}
