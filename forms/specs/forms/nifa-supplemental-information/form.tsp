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
/** NIFA Supplemental Information, Grants.gov version 1.3. */
@Meta.form(#{
  id: "nifa-supplemental-information",
  formName: "NIFA Supplemental Information",
})
@GrantsGov.form(#{
  legacyFormId: 854,
  shortFormName: "NIFA_Supplemental_Info_1_3",
  formVersion: "1.3",
  agencyCode: "SGG",
  ombNumber: "0524-0039",
  expirationDate: "2028-12-31",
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

  /** This field is required. */
  @UI.label("8. Does the research described in this proposal include dual use research of concern or potentially dangerous gain of function research?")
  researchOfConcern: Questions.Types.YesNo;

  /** Attach a file with the conflict of interest list for each key person in this application. */
  @UI.label("9. Conflict of Interest List")
  conflictOfInterestList?: Questions.Types.Attachment;
}
