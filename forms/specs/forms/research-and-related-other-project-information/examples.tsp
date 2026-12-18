import "./form.tsp";
import "./fragments.tsp";

namespace Forms.ResearchAndRelatedOtherProjectInformation.Examples;

const completedOversightReviews: ResearchAndRelatedOtherProjectInformation = #{
  humanSubjects: #{
    involved: true,
    exempt: false,
    irbPending: false,
    irbApprovalDate: plainDate.fromISO("2026-09-16"),
    assuranceNumber: "00012345",
  },
  vertebrateAnimals: #{
    used: true,
    iacucPending: false,
    iacucApprovalDate: plainDate.fromISO("2026-09-17"),
    assuranceNumber: "D12345678",
  },
  proprietaryInformationIncluded: false,
  environmentalImpact: #{
    answer: true,
    explanation: "Field sampling at existing research sites.",
    assessmentOrExemption: #{
      answer: true,
      explanation: "EA completed; see applicable agency instructions.",
    },
  },
  historicSite: #{
    answer: true,
    explanation: "Sampling near an eligible historic research building.",
  },
  internationalActivities: #{
    answer: true,
    countries: "Canada; United Kingdom",
    explanation: "Collaborator field observations.",
  },
  projectSummaryAbstract: "00000000-0000-4000-8000-000000006191",
  projectNarrative: "00000000-0000-4000-8000-000000006192",
  bibliographyReferencesCited: "00000000-0000-4000-8000-000000006193",
  facilitiesOtherResources: "00000000-0000-4000-8000-000000006194",
  equipment: "00000000-0000-4000-8000-000000006195",
  otherAttachments: #[
    "00000000-0000-4000-8000-000000006196",
    "00000000-0000-4000-8000-000000006197"
  ],
};

const exemptResearch: ResearchAndRelatedOtherProjectInformation = #{
  humanSubjects: #{
    involved: true,
    exempt: true,
    exemptionNumbers: #[ExemptionNumber.one, ExemptionNumber.four],
    assuranceNumber: "00012345",
  },
  vertebrateAnimals: #{ used: true, iacucPending: true },
  proprietaryInformationIncluded: false,
  environmentalImpact: #{ answer: false },
  historicSite: #{ answer: false },
  internationalActivities: #{
    answer: true,
    countries: "Canada; United Kingdom",
    explanation: "Collaborator field observations.",
  },
  projectSummaryAbstract: "00000000-0000-4000-8000-000000006191",
  projectNarrative: "00000000-0000-4000-8000-000000006192",
  bibliographyReferencesCited: "00000000-0000-4000-8000-000000006193",
  facilitiesOtherResources: "00000000-0000-4000-8000-000000006194",
  equipment: "00000000-0000-4000-8000-000000006195",
  otherAttachments: #[
    "00000000-0000-4000-8000-000000006196",
    "00000000-0000-4000-8000-000000006197"
  ],
};

const preApplication: ResearchAndRelatedOtherProjectInformation = #{
  humanSubjects: #{ involved: false },
  vertebrateAnimals: #{ used: false },
  proprietaryInformationIncluded: false,
  environmentalImpact: #{ answer: false },
  historicSite: #{ answer: false },
  internationalActivities: #{ answer: false },
};
