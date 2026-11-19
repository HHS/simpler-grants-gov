import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";
import "#questions/certification/index.tsp";
import "#questions/person/title.tsp";

using SimplerForms;

namespace Forms.FRAF30;

// =============================================================================
// PLACES OF PERFORMANCE
// =============================================================================

// `FRA_POPDataType`, which allows an empty line. An entry in the list is a line the
// applicant fills in, so it needs at least one character.
/** One place of performance: a street address, city, county, state and zip code. */
@minLength(1)
@maxLength(200)
scalar PlaceOfPerformance extends string;

// =============================================================================
// SIGNER
// =============================================================================

// The bank's Signer keys, with the name and title typed as one line, as the XSD asks.
model FRAF30Signer {
  /** Completed by Grants.gov upon submission. */
  @UI.label("Signature of Authorized Certifying Official")
  @UI.readOnly
  @Sgg.postPopulate(Sgg.PostPopulationRule.signature)
  signature?: Questions.Certifications.Signature;

  /** Enter the name and title of the official certifying that the certifications in Parts A, B, and C (if C is applicable) are true. This field is required. */
  @UI.label("Typed Name and Title")
  @minLength(1)
  @maxLength(200)
  nameAndTitle: string;

  /** Completed by Grants.gov upon submission. */
  @UI.label("Date")
  @UI.readOnly
  @Sgg.postPopulate(Sgg.PostPopulationRule.currentDate)
  dateSigned?: Questions.Certifications.DateSigned;
}
