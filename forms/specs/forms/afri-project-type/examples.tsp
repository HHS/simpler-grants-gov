import "./form.tsp";

namespace Forms.AFRIProjectType.Examples;

/** An integrated project applying for a standard grant. */
const integratedStandard: AFRIProjectType = #{
  projectType: AFRIProjectTypeCode.Integrated,
  grant: #{ type: AFRIGrantType.Standard },
};

/** A research project applying for a FASE strengthening seed grant. */
const strengtheningSeed: AFRIProjectType = #{
  projectType: AFRIProjectTypeCode.Research,
  grant: #{
    type: AFRIGrantType.FASE,
    faseType: AFRIFASEType.Strengthening,
    strengtheningType: AFRIStrengtheningType.Seed,
  },
};

/** An extension project applying for a grant type the form doesn't list. */
const otherGrant: AFRIProjectType = #{
  projectType: AFRIProjectTypeCode.Extension,
  grant: #{
    type: AFRIGrantType.Other,
    otherDescription: "Food Safety Outreach",
  },
};
