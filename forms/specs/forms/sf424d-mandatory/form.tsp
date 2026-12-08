import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/certification/signer.tsp";
import "#questions/organization/index.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.SF424DMandatory;

// The data only: how an applicant is shown it is `SF424DMandatoryLayout`, in layout.tsp.
/** Assurances for Construction Programs (SF-424D - Mandatory), Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "efc0f2ca-7085-48ce-ad90-224db88cf500",
  xml: "mapping",
})
@Meta.form(#{
  id: "sf424d-mandatory",
  formName: "Assurances for Construction Programs (SF-424D - Mandatory)",
})
@GrantsGov.form(#{
  legacyFormId: 329,
  shortFormName: "Mandatory_SF424D",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0009",
  expirationDate: "2028-06-30",
})
@example(
  Examples.form,
  #{ title: "A transit district's construction assurances" }
)
model SF424DMandatory {
  @UI.label("Applicant Organization")
  organizationName: Questions.Organizations.OrgName;

  signer: Questions.Certifications.AssuranceSigner;
}
