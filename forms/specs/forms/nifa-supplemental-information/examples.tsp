import "./form.tsp";

namespace Forms.NIFASupplementalInfo.Examples;

/** A public land-grant university with an ASAP ID. */
const landGrant: NIFASupplementalInfo = #{
  opportunity: #{
    title: "Agriculture and Food Research Initiative - Foundational and Applied Science",
    number: "USDA-NIFA-AFRI-010000",
    programName: "Plant Health and Production",
    programCode: "A1101",
  },
  applicant: #{
    type: Questions.Organizations.ApplicantType.H,
    additionalType: NIFAAdditionalApplicantType.LandGrant1862,
    supplementalTypes: #[
      NIFASupplementalApplicantType.agriculturalExperimentStation,
      NIFASupplementalApplicantType.cooperativeExtensionService
    ],
    hasAsapId: true,
    asapRecipientId: "1234567",
  },
  keywords: "soil health, cover crops, nitrogen",
  researchOfConcern: false,
};

/** A nonprofit without an ASAP ID. */
const nonprofit: NIFASupplementalInfo = #{
  opportunity: #{
    title: "Community Food Projects Competitive Grants Program",
    number: "USDA-NIFA-CFP-011000",
    programName: "Community Food Projects",
    programCode: "C1234",
  },
  applicant: #{
    type: Questions.Organizations.ApplicantType.M,
    hasAsapId: false,
  },
  keywords: "food security, urban agriculture",
  researchOfConcern: false,
};
