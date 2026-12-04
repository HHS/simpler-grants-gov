import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/organization/index.tsp";
import "#questions/certification/signer.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.AD1047;

// The data only: how an applicant is shown it is `AD1047Layout`, in layout.tsp.
/** USDA AD-1047, Grants.gov version 1.0. */
@Sgg.sync(#{
  instructions: "18d615d4-c103-4922-87af-9509292e9b9e",
  xml: "mapping",
})
@Meta.form(#{ id: "usda-ad-1047", formName: "USDA AD-1047" })
@GrantsGov.form(#{
  legacyFormId: 545,
  shortFormName: "AD_1047",
  formVersion: "1.0",
  agencyCode: "SGG",
  ombNumber: "0505-0027",
  expirationDate: "2025-09-30",
})
@example(Examples.form, #{ title: "A university's certification" })
model AD1047 {
  organizationName: Questions.Organizations.OrgName;

  // `globLib:ProjectNameDataType`. Only this form asks it as an award number or project name.
  /** Enter the PR/Award Number or Project Name. This field is required. */
  @UI.label("PR/Award Number or Project Name")
  @minLength(1)
  @maxLength(60)
  projectName: string;

  signer: Questions.Certifications.Signer;
}
