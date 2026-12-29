import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.AFRIProjectType;

// =============================================================================
// FORM LAYOUT
// =============================================================================

@UI.layout(AFRIProjectType)
model AFRIProjectTypeLayout {
  /**
   * **Who completes this form:** Each project director (PD) applying to the Agriculture and Food Research Initiative (AFRI) Request for Applications (RFA).
   *
   * **How this template is completed:** Select the appropriate Project Type box and Grant Type box(es) (For FASE Grants, select an appropriate sub-category).
   */
  @UI.label("Project and Grant Type")
  types: {
    projectType: AFRIProjectType.projectType;
    grant: AFRIProjectType.grant;
  };

  /**
   * According to the Paperwork Reduction Act of 1995, an agency may not conduct or sponsor, and a person is not required to respond to a collection of information unless it displays a valid OMB control number. The valid OMB control number for this information collection is 0524-0039. The time required to complete this information collection is estimated to average 10 minutes per response, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information.
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
