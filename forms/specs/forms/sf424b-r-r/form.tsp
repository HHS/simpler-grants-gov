import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/certification/signer.tsp";
import "#questions/organization/index.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.SF424BRR;

// The data only: how an applicant is shown it is `SF424BRRLayout`, in layout.tsp.
/** Assurances for Non-Construction Programs (SF-424B - R & R), Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "8a92ca93-0c3c-4ecd-b789-bafb6bab582d",
  xml: "mapping",
})
@Meta.form(#{
  id: "sf424b-r-r",
  formName: "Assurances for Non-Construction Programs (SF-424B - R & R)",
})
@GrantsGov.form(#{
  legacyFormId: 325,
  shortFormName: "RRSF424_SF424B",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0007",
  expirationDate: "2028-07-31",
})
@example(Examples.form, #{ title: "A research institute's assurances" })
model SF424BRR {
  @UI.label("Applicant Organization")
  organizationName: Questions.Organizations.OrgName;

  signer: Questions.Certifications.AssuranceSigner;
}
