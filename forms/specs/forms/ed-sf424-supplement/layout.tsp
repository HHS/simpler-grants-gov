import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.EDSF424Supplement;

// =============================================================================
// FORM LAYOUT
// =============================================================================

// One section per numbered paper item, in DAT order.
@UI.layout(EDSF424Supplement)
model EDSF424SupplementLayout {
  @UI.label("1. Project Director and Applicable Entity Identification Numbers")
  @UI.field(EDSF424Supplement.contacts)
  contacts: {
    @UI.flatten
    @UI.field(EDContacts.projectDirector)
    projectDirector: {
      @UI.flatten name: EDProjectDirector.name;
      levelOfEffort: EDProjectDirector.levelOfEffort;

      // Ask for Zip / Postal Code before Country, and no Province, as the DAT does.
      @UI.flatten
      @UI.field(EDProjectDirector.address)
      address: {
        street1: Questions.Types.AddressZipPlusFour.street1;
        street2: Questions.Types.AddressZipPlusFour.street2;
        city: Questions.Types.AddressZipPlusFour.city;
        county: Questions.Types.AddressZipPlusFour.county;
        state: Questions.Types.AddressZipPlusFour.state;
        @UI.omit province: Questions.Types.AddressZipPlusFour.province;
        zipCode: Questions.Types.AddressZipPlusFour.zipCode;
        country: Questions.Types.AddressZipPlusFour.country;
      };

      phone: EDProjectDirector.phone;
      fax: EDProjectDirector.fax;
      email: EDProjectDirector.email;
      alternateEmail: EDProjectDirector.alternateEmail;
    };

    @UI.flatten identifiers: EDSF424Supplement.identifiers;
  };

  /** For NIA’s that include a definition of “New Potential Grantee” or “Novice Applicant,” complete the following: */
  @UI.label("2. New Potential Grantee or Novice Applicant")
  @UI.field(EDSF424Supplement.noviceApplicant)
  noviceApplicant: {
    answer: EDNoviceApplicant.answer;
    preferencePoints: EDNoviceApplicant.preferencePoints;
  };

  @UI.label("3. Human Subjects Research")
  @UI.field(EDSF424Supplement.compliance)
  compliance: {
    @UI.flatten humanSubjects: EDCompliance.humanSubjects;
  };

  @UI.label("4. Infrastructure Programs and Build America, Buy America Act Applicability")
  babaa: {
    @UI.flatten babaa: EDSF424Supplement.babaa;
  };
}
