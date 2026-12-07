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

  /**
   * Public reporting for collection of information is estimated to average 120 minutes, including the time for reviewing instructions, searching existing data sources, gathering and maintaining the data needed, and completing and reviewing the collection of information. An agency may not conduct or sponsor, and a person is not required to respond to, a collection of information, unless it displays a current valid OMB control number. Send comments regarding this burden estimate or any other aspect of this collection of information, including suggestions for reducing this burden to NIFA, OGFM, 2312 East Bannister Road, Mail Stop 10,000, Kansas City, MO 64131, Attention Policy Section. Do not return the completed form to this address. National Institute of Food and Agriculture US Department of Agriculture OMB No. 0524-0039 Form Approved For Use Through 12/31/2028
   */
  @UI.label("Burden Statement")
  burdenStatement: {};
}
