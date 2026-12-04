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
}
