import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/certification/index.tsp";
import "#questions/person/title.tsp";

using SimplerForms;

namespace Forms.AD3030;

// =============================================================================
// SIGNER
// =============================================================================

// The bank's Signer keys. The form asks the signer's title but not their name.
model AD3030Signer {
  /** Completed by Grants.gov upon submission. */
  @UI.label("5A. Applicant's Signature (By)")
  @UI.readOnly
  @Sgg.postPopulate(Sgg.PostPopulationRule.signature)
  signature?: Questions.Certifications.Signature;

  @UI.label("5B. Title/Relationship of the Individual if Signing in a Representative Capacity")
  title: Questions.People.PersonTitle;

  /** Completed by Grants.gov upon submission. */
  @UI.label("5C. Date Signed (MM-DD-YYYY)")
  @UI.readOnly
  @Sgg.postPopulate(Sgg.PostPopulationRule.currentDate)
  dateSigned?: Questions.Certifications.DateSigned;
}
