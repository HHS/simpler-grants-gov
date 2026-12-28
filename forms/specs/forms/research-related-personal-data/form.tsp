import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#forms/sf424-r-r/form.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;
using CommonModel;

namespace Forms.RRPersonalData;

alias Sources = Population.Sources;

/** Voluntary demographic information for the project director and up to four co-directors. */
@Sgg.sync(#{
  instructions: "02a011b9-5b51-4076-9456-c2606d832516",
  xml: "mapping",
})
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
@Sgg.priority(Forms.SF424Research.ResearchCover)
model PersonalData {
  @UI.label("Project Director/Principal Investigator")
  @UI.readOnly(Director.name)
  @Populate.value(
    Director.name,
    Path<[
      Sources.common,
      Proposal.contacts,
      Contacts.projectDirector,
      Contact.name
    ]>
  )
  projectDirector: Director;

  @UI.label("Co-Project Director/Co-Principal Investigator")
  @UI.widget(Rendering.Widget.FieldList)
  @maxItems(4)
  coProjectDirectors?: Director[];
}
