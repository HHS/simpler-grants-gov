import "@typespec/json-schema";
import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/application/index.tsp";
import "#questions/organization/index.tsp";
import "#questions/project/index.tsp";
import "#questions/certification/signer.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.CD511;

// The data only: how an applicant is shown it is `CD511Layout`, in layout.tsp.
/** CD511 Form, Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "19378c21-5bc4-4253-aa23-25027daf3f06",
  xml: "mapping",
})
@Meta.form(#{ id: "cd511", formName: "CD511 Form" })
@GrantsGov.form(#{
  legacyFormId: 276,
  shortFormName: "CD511",
  formVersion: "1.1",
  agencyCode: "SGG",
})
@example(Examples.awardNumber, #{ title: "An award number" })
@example(Examples.projectName, #{ title: "A project name" })
// Require Award Number or Project Name with two raw if/then rules, as SGG's existing form
// does: `@Validation.atLeastOneOf` emits a root `anyOf`, which the page can't show on either
// field. Replace with a simpler-forms condition after cq.
@TypeSpec.JsonSchema.extension(
  "allOf",
  #[
    #{
      `if`: #{ not: #{ required: #["award_number"] } },
      then: #{ required: #["project_name"] },
    },
    #{
      `if`: #{ not: #{ required: #["project_name"] } },
      then: #{ required: #["award_number"] },
    }
  ]
)
model CD511 {
  /** Enter legal name of applicant, which will undertake the assistance activity. */
  @UI.label("Name of Applicant")
  organizationName: Questions.Organizations.OrgName;

  /** Enter the project award number. Required if Project Name is blank. */
  @UI.label("Award Number")
  awardNumber?: Questions.Applications.FederalAwardId;

  /** Enter the name of the project. Required if Award Number is blank. */
  @UI.label("Project Name")
  projectName?: Questions.Projects.ProjectName;

  signer: Questions.Certifications.Signer;
}
