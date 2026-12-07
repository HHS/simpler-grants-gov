import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/types/attachment.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;

namespace Forms.NIFASupplementalInfo;

// The data only: how an applicant is shown it is `NIFASupplementalInfoLayout`, in layout.tsp.
/** NIFA Supplemental Information, Grants.gov version 1.2. */
@Sgg.sync(#{
  instructions: "5fb88534-99d4-4e11-8e0f-bc7b0f2f4486",
  xml: "mapping",
})
@Meta.form(#{
  id: "nifa-supplemental-information",
  formName: "NIFA Supplemental Information",
})
@GrantsGov.form(#{
  legacyFormId: 483,
  shortFormName: "NIFA_Supplemental_Info_1_2",
  formVersion: "1.2",
  agencyCode: "SGG",
  ombNumber: "0524-0039",
  expirationDate: "2025-08-31",
})
@example(
  Examples.landGrant,
  #{ title: "Land-grant university with an ASAP ID" }
)
@example(Examples.nonprofit, #{ title: "Nonprofit without an ASAP ID" })
model NIFASupplementalInfo {
  opportunity: NIFAOpportunity;
  applicant: NIFAApplicant;

  /** Enter the most relevant key words which describe the proposed project. This field is required. */
  @UI.label("7. Key Words")
  @minLength(1)
  @maxLength(100)
  keywords: string;

  /** Attach a file with the conflict of interest list for each key person in this application. */
  @UI.label("8. Conflict of Interest List")
  conflictOfInterestList?: Questions.Types.Attachment;
}
