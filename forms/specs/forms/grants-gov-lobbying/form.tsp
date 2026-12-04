import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/organization/index.tsp";
import "#questions/certification/signer.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.GrantsGovLobbying;

// The data only: how an applicant is shown it is `GrantsGovLobbyingLayout`, in layout.tsp.
/** Grants.gov Lobbying Form, Grants.gov version 1.1. */
@Sgg.sync(#{
  instructions: "b67845f0-47e4-4d5d-a70e-a0a717f98165",
  xml: "mapping",
})
@Meta.form(#{ id: "grants-gov-lobbying", formName: "Grants.gov Lobbying Form" })
@GrantsGov.form(#{
  legacyFormId: 255,
  shortFormName: "GG_LobbyingForm",
  formVersion: "1.1",
  agencyCode: "SGG",
  ombNumber: "4040-0013",
  expirationDate: "2028-06-30",
})
@example(Examples.form, #{ title: "A research institute's certification" })
model GrantsGovLobbying {
  @UI.label("Applicant's Organization")
  organizationName: Questions.Organizations.OrgName;

  signer: Questions.Certifications.Signer;
}
