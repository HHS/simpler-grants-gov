import "simpler-forms";

import "#forms/index.tsp";

using SimplerForms;

namespace Forms.AFRIProjectType;

// =============================================================================
// GRANT TYPE
// =============================================================================

// The DAT grays out each follow-up until its parent choice is selected, so the form shows
// it only then. A follow-up left from an earlier choice still passes the XSD, so the XML
// keeps it.
model AFRIGrant {
  /** One selection is required. */
  @UI.label("Grant Type")
  @UI.widget(Rendering.Widget.Radio)
  type: AFRIGrantType;

  /** Select one option. */
  @UI.visible(When<Is<AFRIGrant.type, "eq", AFRIGrantType.FASE>>)
  @UI.label("FASE Grant Type")
  @UI.widget(Rendering.Widget.Radio)
  faseType?: AFRIFASEType;

  /** Select one option. */
  @UI.visible(
    When<And<[
      Is<AFRIGrant.type, "eq", AFRIGrantType.FASE>,
      Is<AFRIGrant.faseType, "eq", AFRIFASEType.Strengthening>
    ]>>
  )
  @UI.label("Strengthening Grant Type")
  @UI.widget(Rendering.Widget.Radio)
  strengtheningType?: AFRIStrengtheningType;

  /** Insert the name of the "Other" Grant Type. (Refer to the funding opportunity for available options to this field.) */
  @UI.visible(When<Is<AFRIGrant.type, "eq", AFRIGrantType.Other>>)
  @Validation.required(When<Is<AFRIGrant.type, "eq", AFRIGrantType.Other>>)
  @UI.label("Other Grant Type")
  @minLength(1)
  @maxLength(60)
  otherDescription?: string;
}

// =============================================================================
// ANSWER TYPES
// =============================================================================

enum AFRIProjectTypeCode {
  Research: "Research",
  Education: "Education",
  Extension: "Extension",
  Integrated: "Integrated",
}

enum AFRIGrantType {
  Standard: "Standard",
  CAP: "Coordinated Agricultural Project (CAP)",
  Planning: "Planning / Coordination",
  Conference: "Conference",
  FASE: "Food and Agriculture Science Enhancement (FASE)",
  Other: "Other",
}

enum AFRIFASEType {
  Predoctoral: "Predoctoral Fellowship",
  Postdoctoral: "Postdoctoral Fellowship",
  NewInvestigatorSeed: "New Investigator Seed",
  NewInvestigatorStandard: "New Investigator Standard",
  Strengthening: "Strengthening",
}

enum AFRIStrengtheningType {
  Sabbatical: "Sabbatical",
  Equipment: "Equipment",
  NewInvestigatorSeed: "New Investigator Strengthening Seed",
  NewInvestigatorStandard: "New Investigator Strengthening Standard",
  Seed: "Strengthening Seed",
  Standard: "Strengthening Standard",
  CAP: "Strengthening CAP",
  Conference: "Strengthening Conference",
}
