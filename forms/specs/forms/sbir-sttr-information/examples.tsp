import "./form.tsp";

namespace Forms.SbirSttrInformation.Examples;

const hhsPhaseI: SbirSttrInformation = #{
  application: #{
    agency: SbirAgency.HHS,
    applicationType: SbirApplicationType.PhaseI,
  },
  smallBusiness: #{
    sbcControlId: "001234567",
    eligibilityCertification: true,
    anticipatedPersonnel: 2,
    majorityVentureCapitalOwned: false,
    facultyOrStudentOwned: false,
    hubZoneLocated: false,
  },
  program: #{
    type: SbirProgramType.SBIR,
    phaseIIAwardsReceived: false,
    principalInvestigatorPrimaryEmployment: false,
  },
  project: #{
    federalSubcontracts: #{ answer: false },
    domesticResearch: #{ answer: true },
    equivalentFederalWork: #{ answer: false },
    disclosurePermitted: false,
    tabaFundsRequested: false,
  },
};
