import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.NIFASupplementalInfo;

// =============================================================================
// FORM LAYOUT
// =============================================================================

// One section per numbered paper item, except the three applicant type items, which
// share one.
@UI.layout(NIFASupplementalInfo)
model NIFASupplementalInfoLayout {
  /** Please complete this form in conjunction with the SF-424 Application for Federal Financial Assistance. */
  @UI.label("1. Funding Opportunity")
  @UI.field(NIFASupplementalInfo.opportunity)
  opportunity: {
    title: NIFAOpportunity.title;
    number: NIFAOpportunity.number;
  };

  @UI.label("2. Program to which you are applying")
  program: {
    programName: NIFASupplementalInfo.opportunity::type.programName;
    programCode: NIFASupplementalInfo.opportunity::type.programCode;
  };

  @UI.label("3-5. Type of Applicant")
  @UI.field(NIFASupplementalInfo.applicant)
  applicant: {
    type: NIFAApplicant.type;
    additionalType: NIFAApplicant.additionalType;
    supplementalTypes: NIFAApplicant.supplementalTypes;
  };

  @UI.label("6. ASAP Recipient Information")
  asap: {
    hasAsapId: NIFASupplementalInfo.applicant::type.hasAsapId;
    asapRecipientId: NIFASupplementalInfo.applicant::type.asapRecipientId;

    @UI.omit
    coverSheetHasApplicantType: NIFASupplementalInfo.coverSheetHasApplicantType;
  };

  @UI.label("7. Key Words")
  keywords: {
    keywords: NIFASupplementalInfo.keywords;
  };

  @UI.label("8. Research of Concern")
  researchOfConcern: {
    researchOfConcern: NIFASupplementalInfo.researchOfConcern;
  };

  @UI.label("9. Conflict of Interest List")
  conflictOfInterest: {
    conflictOfInterestList: NIFASupplementalInfo.conflictOfInterestList;
  };
}
