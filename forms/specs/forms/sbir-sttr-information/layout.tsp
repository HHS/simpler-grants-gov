import "simpler-forms";

import "./form.tsp";

using SimplerForms;

namespace Forms.SbirSttrInformation;

@UI.layout(SbirSttrInformation)
model Layout {
  // Each top-level group needs a heading. The DAT starts with the form title.
  @UI.label("SBIR/STTR Information")
  @UI.field(SbirSttrInformation.application)
  application: {
    agency: Application.agency;
    otherAgency: Application.otherAgency;

    @UI.flatten
    @UI.field(SbirSttrInformation.smallBusiness)
    smallBusiness: {
      sbcControlId: SmallBusiness.sbcControlId;
    };

    @UI.flatten
    @UI.field(SbirSttrInformation.program)
    program: {
      type: Program.type;
    };

    applicationType: Application.applicationType;
    phaseILetterOfIntentNumber: Application.phaseILetterOfIntentNumber;
    agencyTopicSubtopic: Application.agencyTopicSubtopic;
  };

  @UI.label("Questions 1-8 must be completed by all SBIR and STTR Applicants")
  @UI.field(SbirSttrInformation.project)
  project: {
    eligibilityCertification: SbirSttrInformation.smallBusiness::type.eligibilityCertification;
    anticipatedPersonnel: SbirSttrInformation.smallBusiness::type.anticipatedPersonnel;
    majorityVentureCapitalOwned: SbirSttrInformation.smallBusiness::type.majorityVentureCapitalOwned;
    facultyOrStudentOwned: SbirSttrInformation.smallBusiness::type.facultyOrStudentOwned;
    @UI.flatten federalSubcontracts: Project.federalSubcontracts;
    hubZoneLocated: SbirSttrInformation.smallBusiness::type.hubZoneLocated;
    @UI.flatten domesticResearch: Project.domesticResearch;
    @UI.flatten equivalentFederalWork: Project.equivalentFederalWork;
    disclosurePermitted: Project.disclosurePermitted;
    tabaFundsRequested: Project.tabaFundsRequested;
    commercializationPlan: SbirSttrInformation.application::type.commercializationPlan;
  };

  /** Questions 9 and 10 apply only to SBIR applications. If you are submitting ONLY an STTR application, leave questions 9 and 10 blank and proceed to question 11. */
  @UI.enabled(
    When<Is<
      Path<[SbirSttrInformation.program, Program.type]>,
      "in",
      [SbirProgramType.SBIR, SbirProgramType.Both]
    >>
  )
  @UI.label("SBIR-Specific Questions")
  sbir: {
    phaseIIAwardsReceived: SbirSttrInformation.program::type.phaseIIAwardsReceived;
    commercializationHistory: SbirSttrInformation.program::type.commercializationHistory;
    principalInvestigatorPrimaryEmployment: SbirSttrInformation.program::type.principalInvestigatorPrimaryEmployment;
  };

  /** Questions 11 - 13 apply only to STTR applications. If you are submitting ONLY an SBIR application, leave questions 11 - 13 blank. */
  @UI.enabled(
    When<Is<
      Path<[SbirSttrInformation.program, Program.type]>,
      "in",
      [SbirProgramType.STTR, SbirProgramType.Both]
    >>
  )
  @UI.label("STTR-Specific Questions")
  sttr: {
    appointmentAndMinimumEffortCertified: SbirSttrInformation.program::type.appointmentAndMinimumEffortCertified;
    smallBusinessAndInstitutionWorkSharesCertified: SbirSttrInformation.program::type.smallBusinessAndInstitutionWorkSharesCertified;
    researchPartnerUei: SbirSttrInformation.program::type.researchPartnerUei;
  };
}
