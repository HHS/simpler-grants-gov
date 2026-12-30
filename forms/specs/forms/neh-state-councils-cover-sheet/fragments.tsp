import "simpler-forms";

import "#forms/index.tsp";
import "#questions/humanities/index.tsp";

using SimplerForms;

namespace Forms.NEHStateCouncils;

// =============================================================================
// PROJECT DIRECTOR
// =============================================================================

model NEHContacts {
  projectDirector: NEHProjectDirector;
}

model NEHProjectDirector {
  /** Enter the humanities fields of study that most closely matches the Project Director's major field of study. */
  @UI.label("Major Field of Study")
  @UI.widget(Rendering.Widget.Select)
  fieldOfStudy: Questions.Humanities.FieldOfStudy;
}

// =============================================================================
// INSTITUTION
// =============================================================================

model NEHApplicant {
  /** Select the type that best describes your institution. */
  @UI.label("Organization Type")
  @UI.widget(Rendering.Widget.Select)
  type: NEHStateCouncil;
}

// The DAT lists the state and territorial humanities councils, each with NEH's code. The
// form stores the council's name, and xsd.tsp writes its code.
enum NEHStateCouncil {
  alabamaHumanitiesFoundation: "Alabama Humanities Foundation",
  alaskaHumanitiesForum: "Alaska Humanities Forum",
  amerikaSamoaHumanitiesCouncil: "Amerika Samoa Humanities Council",
  arizonaHumanities: "Arizona Humanities",
  arkansasHumanitiesCouncil: "Arkansas Humanities Council",
  calHumanities: "Cal Humanities",
  coloradoHumanities: "Colorado Humanities",
  connecticutHumanitiesCouncil: "Connecticut Humanities Council",
  delawareHumanitiesForum: "Delaware Humanities Forum",
  floridaHumanitiesCouncil: "Florida Humanities Council",
  fundacionPuertorriquenaDeLasHumanidades: "Fundacion Puertorriquena de las Humanidades",
  georgiaHumanitiesCouncil: "Georgia Humanities Council",
  guamHumanitiesCouncil: "Guam Humanities Council",
  hawaiICouncilForTheHumanities: "Hawai'i Council for the Humanities",
  humanitiesCouncilOfWashingtonDc: "Humanities Council of Washington, DC",
  humanitiesCouncilSc: "Humanities Council SC",
  humanitiesIowa: "Humanities Iowa",
  humanitiesMontana: "Humanities Montana",
  humanitiesNebraska: "Humanities Nebraska",
  humanitiesTennessee: "Humanities Tennessee",
  humanitiesTexas: "Humanities Texas",
  humanitiesWashington: "Humanities Washington",
  idahoHumanitiesCouncil: "Idaho Humanities Council",
  illinoisHumanitiesCouncil: "Illinois Humanities Council",
  indianaHumanities: "Indiana Humanities",
  kansasHumanitiesCouncil: "Kansas Humanities Council",
  kentuckyHumanitiesCouncilInc: "Kentucky Humanities Council, Inc",
  louisianaEndowmentForTheHumanities: "Louisiana Endowment for the Humanities",
  maineHumanitiesCouncil: "Maine Humanities Council",
  marylandHumanitiesCouncilInc: "Maryland Humanities Council, Inc.",
  massHumanities: "Mass Humanities",
  michiganHumanitiesCouncil: "Michigan Humanities Council",
  minnesotaHumanitiesCenter: "Minnesota Humanities Center",
  mississippiHumanitiesCouncil: "Mississippi Humanities Council",
  missouriHumanitiesCouncil: "Missouri Humanities Council",
  nevadaHumanities: "Nevada Humanities",
  newHampshireHumanitiesCouncil: "New Hampshire Humanities Council",
  newJerseyCouncilForTheHumanities: "New Jersey Council for the Humanities",
  newMexicoHumanitiesCouncil: "New Mexico Humanities Council",
  newYorkCouncilForTheHumanities: "New York Council for the Humanities",
  northCarolinaHumanitiesCouncil: "North Carolina Humanities Council",
  northDakotaHumanitiesCouncil: "North Dakota Humanities Council",
  northernMarianasHumanitiesCouncil: "Northern Marianas Humanities Council",
  ohioHumanitiesCouncil: "Ohio Humanities Council",
  oklahomaHumanitiesCouncil: "Oklahoma Humanities Council",
  oregonHumanities: "Oregon Humanities",
  pennsylvaniaHumanitiesCouncil: "Pennsylvania Humanities Council",
  rhodeIslandCouncilForTheHumanities: "Rhode Island Council for the Humanities",
  southDakotaHumanitiesCouncil: "South Dakota Humanities Council",
  utahHumanitiesCouncil: "Utah Humanities Council",
  vermontHumanitiesCouncil: "Vermont Humanities Council",
  virginIslandsHumanitiesCouncil: "Virgin Islands Humanities Council",
  virginiaFoundationForTheHumanities: "Virginia Foundation for the Humanities",
  westVirginiaHumanitiesCouncil: "West Virginia Humanities Council",
  wisconsinHumanitiesCouncil: "Wisconsin Humanities Council",
  wyomingHumanitiesCouncil: "Wyoming Humanities Council",
}

// =============================================================================
// APPLICATION
// =============================================================================

model NEHApplication {
  /** Select either New or Supplement to identify the application type. */
  @UI.label("Type of Application")
  @UI.widget(Rendering.Widget.Radio)
  applicationType: NEHApplicationType;

  /** If this application is a supplement, enter the current grant number(s). This field is required if application is a supplement. */
  @UI.visible(
    When<Is<
      NEHApplication.applicationType,
      "eq",
      NEHApplicationType.supplement
    >>
  )
  @Validation.required(
    When<Is<
      NEHApplication.applicationType,
      "eq",
      NEHApplicationType.supplement
    >>
  )
  @UI.label("If supplement, list current grant number(s)")
  @minLength(1)
  @maxLength(50)
  priorAwardNumber?: string;
}

enum NEHApplicationType {
  new: "New",
  supplement: "Supplement",
}

// =============================================================================
// PROJECT FIELDS
// =============================================================================

model NEHClassification {
  // The DAT asks a primary field, then a secondary and a tertiary one, each enabled once the
  // one before it is answered. A list of one to three asks the same thing, in that order.
  /** Select up to three humanities fields that most closely match the project. The first field you select is the primary field. */
  @UI.label("Project Fields")
  @minItems(1)
  @maxItems(3)
  @JsonSchema.uniqueItems
  disciplines: Questions.Humanities.Discipline[];
}
