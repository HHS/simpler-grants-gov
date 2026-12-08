import "simpler-forms";

import "#forms/index.tsp";
import "#questions/certification/signer.tsp";
import "#questions/organization/index.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.SF424D;

// The data only: how an applicant is shown it is `SF424DLayout`, in layout.tsp.
/** Assurances for Construction Programs (SF-424D), Grants.gov version 1.1. */
@Meta.form(#{
  id: "sf424d",
  formName: "Assurances for Construction Programs (SF-424D)",
})
@GrantsGov.form(#{
  legacyFormId: 238,
  shortFormName: "SF424D",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0009",
  expirationDate: "2028-06-30",
})
@example(
  Examples.form,
  #{ title: "A water authority's construction assurances" }
)
model SF424D {
  @UI.label("Applicant Organization")
  organizationName: Questions.Organizations.OrgName;

  signer: Questions.Certifications.AssuranceSigner;
}
