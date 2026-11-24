import "./form.tsp";

namespace Forms.NasaOtherProjectInformation.Examples;

const noFollowUps: NasaOtherProjectInformation = #{
  civilService: #{ personnelParticipate: false },
  historicImpact: #{ couldAffectHistoricSitesOrObjects: false },
  internationalParticipation: #{ hasInternationalParticipation: false },
};

const withFollowUps: NasaOtherProjectInformation = #{
  civilService: #{
    personnelParticipate: true,
    fiscalYear1: FiscalYear.year2021,
    fullTimeEquivalents1: "0.50",
    fiscalYear2: FiscalYear.year2020,
    fullTimeEquivalents2: "0",
  },
  historicImpact: #{
    couldAffectHistoricSitesOrObjects: true,
    explanation: "The project may affect a historic wind tunnel. The team will consult its steward before work begins.",
  },
  internationalParticipation: #{
    hasInternationalParticipation: true,
    collaborator: true,
    facility: true,
    explanation: "An international partner will provide access to an observatory and collaborate on reviewing the results.",
  },
  programSpecificData: "00000000-0000-4000-8000-000000000001",
  appendices: #[
    "00000000-0000-4000-8000-000000000002",
    "00000000-0000-4000-8000-000000000003"
  ],
  endorsementLetters: #["00000000-0000-4000-8000-000000000004"],
  irbAndAcucLetters: #["00000000-0000-4000-8000-000000000005"],
};
