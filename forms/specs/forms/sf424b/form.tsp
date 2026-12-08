import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/certification/signer.tsp";
import "#questions/organization/index.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.SF424B;

// The data only: how an applicant is shown it is `SF424BLayout`, in layout.tsp.
/** Assurances for Non-Construction Programs (SF-424B), Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "4f42d284-81b7-4e4c-8df0-b93967bc645a",
  xml: "mapping",
})
@Meta.form(#{
  id: "sf424b",
  formName: "Assurances for Non-Construction Programs (SF-424B)",
})
@GrantsGov.form(#{
  legacyFormId: 240,
  shortFormName: "SF424B",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0007",
  expirationDate: "2028-07-31",
})
@example(Examples.form, #{ title: "A university's assurances" })
model SF424B {
  @UI.label("Applicant Organization")
  organizationName: Questions.Organizations.OrgName;

  signer: Questions.Certifications.AssuranceSigner;
}
