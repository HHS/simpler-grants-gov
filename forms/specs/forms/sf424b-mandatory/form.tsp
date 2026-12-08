import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/certification/signer.tsp";
import "#questions/organization/index.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.SF424BMandatory;

// The data only: how an applicant is shown it is `SF424BMandatoryLayout`, in layout.tsp.
/** Assurances for Non-Construction Programs (SF-424B - Mandatory), Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "41318bb6-ad17-4951-9934-5095d5893bfe",
  xml: "mapping",
})
@Meta.form(#{
  id: "sf424b-mandatory",
  formName: "Assurances for Non-Construction Programs (SF-424B - Mandatory)",
})
@GrantsGov.form(#{
  legacyFormId: 328,
  shortFormName: "Mandatory_SF424B",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0007",
  expirationDate: "2028-07-31",
})
@example(Examples.form, #{ title: "A county health department's assurances" })
model SF424BMandatory {
  @UI.label("Applicant Organization")
  organizationName: Questions.Organizations.OrgName;

  signer: Questions.Certifications.AssuranceSigner;
}
