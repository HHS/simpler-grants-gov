import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;

namespace Forms.AFRIProjectType;

// The data only: how an applicant is shown it is `AFRIProjectTypeLayout`, in layout.tsp.
/** AFRI Project Type, Grants.gov version 2.0. */
@Sgg.sync(#{
  instructions: "fa52e425-5fad-418b-b1de-1a15412921ca",
  xml: "mapping",
})
@Meta.form(#{ id: "afri-project-type", formName: "AFRI Project Type" })
@GrantsGov.form(#{
  legacyFormId: 796,
  shortFormName: "AFRI_Project_Type_2_0",
  formVersion: "2.0",
  agencyCode: "SGG",
  ombNumber: "0524-0039",
  expirationDate: "2025-08-31",
})
@example(Examples.integratedStandard, #{ title: "Integrated standard grant" })
@example(
  Examples.strengtheningSeed,
  #{ title: "FASE strengthening seed grant" }
)
@example(Examples.otherGrant, #{ title: "Other grant type" })
model AFRIProjectType {
  /** One selection is required. */
  @UI.label("Project Type")
  @UI.widget(Rendering.Widget.Radio)
  projectType: AFRIProjectTypeCode;

  grant: AFRIGrant;
}
