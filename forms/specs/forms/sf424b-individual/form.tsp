import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/certification/signer.tsp";
import "#questions/organization/index.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.SF424BIndividual;

// The data only: how an applicant is shown it is `SF424BIndividualLayout`, in layout.tsp.
/** Assurances for Non-Construction Programs (SF-424B Individual), Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "88f8d0c3-29a1-48eb-9243-32530b77feef",
  xml: "mapping",
})
@Meta.form(#{
  id: "sf424b-individual",
  formName: "Assurances for Non-Construction Programs (SF-424B Individual)",
})
@GrantsGov.form(#{
  legacyFormId: 521,
  shortFormName: "Individual_SF424B",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0007",
  expirationDate: "2028-07-31",
})
@example(Examples.form, #{ title: "An individual applicant's assurances" })
model SF424BIndividual {
  /** Enter the name of the applicant. */
  @UI.label("Applicant Name")
  organizationName: Questions.Organizations.OrgName;

  signer: Questions.Certifications.AssuranceSigner;
}
