import "simpler-forms";
import "simpler-forms-sgg";

import "#questions/index.tsp";
import "#questions/certification/index.tsp";
import "#questions/person/name.tsp";
import "#questions/person/title.tsp";

using SimplerForms;

namespace Questions.Certifications;

// The person who signs an attestation form, by name and title. Grants.gov adds the signature
// and date on submission. Forms that ask a different mix use these keys in their own
// fragments.tsp.
/** The authorized representative who signs the form. */
@Meta.question(#{ id: "certification/signer" })
@Meta.tag(Catalogue.Tag.person)
@UI.label("Signer")
model Signer {
  name: Questions.People.PersonName;
  title: Questions.People.PersonTitle;

  /** Completed by Grants.gov upon submission. */
  @UI.label("Signature")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.postPopulate(Sgg.PostPopulationRule.signature)
  signature?: Questions.Certifications.Signature;

  /** Completed by Grants.gov upon submission. */
  @UI.label("Date Signed")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.postPopulate(Sgg.PostPopulationRule.currentDate)
  dateSigned?: Questions.Certifications.DateSigned;
}

// The SF-424B and SF-424D assurances ask only the signer's title. Grants.gov writes the
// signature in place of a name.
/** The authorized certifying official who signs the assurances. */
@Meta.question(#{ id: "certification/assurance-signer" })
@Meta.tag(Catalogue.Tag.person)
@UI.label("Signer")
model AssuranceSigner {
  title: Questions.People.PersonTitle;

  /** Completed by Grants.gov upon submission. */
  @UI.label("Signature")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.postPopulate(Sgg.PostPopulationRule.signature)
  signature?: Questions.Certifications.Signature;

  /** Completed by Grants.gov upon submission. */
  @UI.label("Date Signed")
  @UI.readOnly
  @Meta.role(ResponseRole.systemValue)
  @Sgg.postPopulate(Sgg.PostPopulationRule.currentDate)
  dateSigned?: Questions.Certifications.DateSigned;
}
