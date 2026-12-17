import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/organization/index.tsp";
import "#questions/certification/index.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.LaborStandards;

// The data only: how an applicant is shown it is `LaborStandardsLayout`, in layout.tsp.
/** ASSURANCES AS TO LABOR STANDARDS, Grants.gov version 1.0. */
@Sgg.sync(#{
  instructions: "993922cc-2b42-4238-8232-562a4d90d5ae",
  xml: "mapping",
})
@Meta.form(#{
  id: "labor-standards",
  formName: "ASSURANCES AS TO LABOR STANDARDS",
})
@GrantsGov.form(#{
  legacyFormId: 700,
  shortFormName: "NEH_Labor_Standards",
  formVersion: "1.0",
  agencyCode: "SGG",
  ombNumber: "3136-0134",
  expirationDate: "2027-10-31",
})
@example(Examples.form, #{ title: "A university's assurances" })
model LaborStandards {
  @UI.label("Institution Name")
  organizationName: Questions.Organizations.OrgName;

  /** Completed by Grants.gov upon submission. */
  @UI.label("Signature of Institutional Grants Administrator or AOR")
  @UI.readOnly
  @Sgg.postPopulate(Sgg.PostPopulationRule.signature)
  signature?: Questions.Certifications.Signature;

  /** Completed by Grants.gov upon submission. */
  @UI.label("Date")
  @UI.readOnly
  @Sgg.postPopulate(Sgg.PostPopulationRule.currentDate)
  dateSigned?: Questions.Certifications.DateSigned;
}
