import "form-library-xml";
import "simpler-forms";

import "#forms/index.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;

namespace Forms.RRPersonalData;

/** Voluntary demographic information for the project director and up to four co-directors. */
@Meta.form(#{
  id: "research-related-personal-data",
  formName: "Research & Related Personal Data",
})
@GrantsGov.form(#{
  legacyFormId: 357,
  shortFormName: "RR_PersonalData_1_2",
  formVersion: "1.2",
  agencyCode: "SGG",
  ombNumber: "4040-0001",
  expirationDate: "2029-01-31",
})
@example(Examples.threeDirectors)
model PersonalData {
  @UI.label("Project Director/Principal Investigator")
  projectDirector: Director;

  @UI.label("Co-Project Director/Co-Principal Investigator")
  @UI.widget(Rendering.Widget.FieldList)
  @maxItems(4)
  coProjectDirectors?: Director[];
}
