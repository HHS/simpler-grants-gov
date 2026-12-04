import "simpler-forms";

import "#forms/index.tsp";

using SimplerForms;

namespace Forms.NEHInstitutionalProfile;

// =============================================================================
// PROFILE
// =============================================================================

model NEHProfile {
  /** Select one option for your organization's operating budget. One selection is required. */
  @UI.label("1. Operating Budget: Indicate the size of the operating budget in the most recently completed fiscal year.")
  @UI.widget(Rendering.Widget.Radio)
  operatingBudget: NEHOperatingBudget;

  /** Select one option for your organization's number of full time staff members. One selection is required. */
  @UI.label("2. Full-Time Staff: Indicate the number of full-time paid staff members.")
  @UI.widget(Rendering.Widget.Radio)
  fullTimeStaff: NEHStaffCount;

  /** Select one option for your organization's number of part time staff members. One selection is required. */
  @UI.label("3. Part-Time Staff: Indicate the number of part-time paid staff members.")
  @UI.widget(Rendering.Widget.Radio)
  partTimeStaff: NEHStaffCount;

  /** Select one option for your organization's number of volunteers. One selection is required. */
  @UI.label("4. Volunteers: Indicate the number of volunteers.")
  @UI.widget(Rendering.Widget.Radio)
  volunteers: NEHStaffCount;

  /** Select one option for the number of days your organization is open each year. One selection is required. */
  @UI.label("5. Days Open per Year")
  @UI.widget(Rendering.Widget.Radio)
  daysOpen: NEHDaysOpen;
}

// =============================================================================
// ANSWER TYPES
// =============================================================================

enum NEHOperatingBudget {
  below250k: "below $250,000",
  from250kTo750k: "$250,000 - $749,999",
  from750kTo2m: "$750,000 - $2,000,000",
  above2m: "above $2,000,000",
}

enum NEHStaffCount {
  upTo2: "2 or less",
  from3To10: "3 - 10",
  from11To20: "11 - 20",
  above20: "above 20",
}

enum NEHDaysOpen {
  under120: "Less than 119",
  atLeast120: "120 or more",
}

enum NEHPreviousApplications {
  firstToAgency: "This application is the first submitted by the organization to NEH.",
  firstToProgram: "This application is the first submitted by the organization to this NEH program.",
  neither: "The organization has applied to this NEH program before.",
}
