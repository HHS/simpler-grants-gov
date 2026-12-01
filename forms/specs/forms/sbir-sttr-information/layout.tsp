import "simpler-forms";
import "./form.tsp";
using SimplerForms;
namespace Forms.SbirSttrInformation;

@UI.layout(SbirSttrInformation)
model Layout {
  @UI.label("Agency and small business identification")
  application: {
    agency: SbirSttrInformation.agency;
    otherAgency: SbirSttrInformation.otherAgency;
    sbcControlId: SbirSttrInformation.sbcControlId;
    programType: SbirSttrInformation.programType;
    applicationType: SbirSttrInformation.applicationType;
    phaseILetterOfIntentNumber: SbirSttrInformation.phaseILetterOfIntentNumber;
    agencyTopicSubtopic: SbirSttrInformation.agencyTopicSubtopic;
  };

  @UI.label("Small business eligibility and ownership")
  eligibility: {
    eligibilityCertification: SbirSttrInformation.eligibilityCertification;
    anticipatedPersonnel: SbirSttrInformation.anticipatedPersonnel;
    majorityVentureCapitalOwned: SbirSttrInformation.majorityVentureCapitalOwned;
    facultyOrStudentOwned: SbirSttrInformation.facultyOrStudentOwned;
  };

  @UI.label("Project and federal assistance questions")
  project: {
    federalSubcontractsIncluded: SbirSttrInformation.federalSubcontractsIncluded;
    laboratoryOrAgencyNames: SbirSttrInformation.laboratoryOrAgencyNames;
    hubZoneLocated: SbirSttrInformation.hubZoneLocated;
    researchEntirelyInUnitedStates: SbirSttrInformation.researchEntirelyInUnitedStates;
    outsideUnitedStatesExplanation: SbirSttrInformation.outsideUnitedStatesExplanation;
    equivalentFederalWork: SbirSttrInformation.equivalentFederalWork;
    equivalentWorkAgencies: SbirSttrInformation.equivalentWorkAgencies;
    disclosurePermitted: SbirSttrInformation.disclosurePermitted;
    tabaFundsRequested: SbirSttrInformation.tabaFundsRequested;
    commercializationPlan: SbirSttrInformation.commercializationPlan;
  };

  @UI.hiddenWhen(SbirSttrInformation.programType, "STTR")
  @UI.label("SBIR questions")
  sbir: {
    phaseIIAwardsReceived: SbirSttrInformation.phaseIIAwardsReceived;
    commercializationHistory: SbirSttrInformation.commercializationHistory;
    principalInvestigatorPrimaryEmployment: SbirSttrInformation.principalInvestigatorPrimaryEmployment;
  };

  @UI.label("STTR questions")
  sttr: {
    appointmentAndMinimumEffortCertified: SbirSttrInformation.appointmentAndMinimumEffortCertified;
    smallBusinessAndInstitutionWorkSharesCertified: SbirSttrInformation.smallBusinessAndInstitutionWorkSharesCertified;
    researchPartnerUei: SbirSttrInformation.researchPartnerUei;
  };
}
