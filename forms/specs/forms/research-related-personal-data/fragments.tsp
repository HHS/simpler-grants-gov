import "@typespec/json-schema";
import "simpler-forms";

import "#questions/person/name.tsp";

using SimplerForms;

namespace Forms.RRPersonalData;

const disabilityExclusiveValues = #["None", "Do Not Wish to Provide"];

model Director {
  @UI.label("Name")
  name: Questions.People.PersonName;

  /** Select one. */
  @UI.label("Sex")
  gender?: Gender;

  /**
   * Choose one or more. To select “Do Not Wish to Provide”, remove all other selections.
   *
   * American Indian or Alaska Native:  A person having origins in any of the original peoples of North, Central, or South America, and who maintains tribal affiliation or community attachment.
   *
   * Asian: A person having origins in any of the original peoples of the Far East, Southeast Asia, or the Indian subcontinent, including, for example, Cambodia, China, India, Japan, Korea, Malaysia, Pakistan, The Philippine Islands, Thailand, and Vietnam.  (Note, individuals from the Philippine Islands have been recorded as Pacific Islanders in previous data collection strategies.)
   *
   * Black or African American:  A person having origins in any of the black racial groups of Africa.
   *
   * Native Hawaiian or Other Pacific Islander:  A person having origins in any of the original peoples of Hawaii, Guam, Samoa, or other Pacific Islands.
   *
   * White:  A person having origins in any of the original peoples of Europe, the Middle East or North Africa.
   */
  @UI.label("Race (check all that apply)")
  @UI.widget(Rendering.Widget.MultiSelect)
  @maxItems(5)
  @TypeSpec.JsonSchema.extension("uniqueItems", true)
  @Validation.exclusiveValues("Do Not Wish to Provide")
  race?: Race[];

  /**
   * Choose one.
   *
   * Hispanic or Latino:  A person of Mexican, Puerto Rican, Cuban, South or Central American, or other Spanish culture or origin, regardless of race.
   */
  @UI.label("Ethnicity")
  ethnicity?: Ethnicity;

  /** Select one or more. To select “None” or “Do Not Wish to Provide”, remove all other selections. */
  @UI.label("Disability Status (check all that apply)")
  @UI.widget(Rendering.Widget.MultiSelect)
  @maxItems(4)
  @TypeSpec.JsonSchema.extension("uniqueItems", true)
  // @Validation.exclusiveValues emits one rule per option. Use the same metadata
  // with one rule so choosing both options produces one warning.
  @TypeSpec.JsonSchema.extension(
    "x-exclusive-values",
    disabilityExclusiveValues
  )
  @TypeSpec.JsonSchema.extension(
    "allOf",
    #[
      #{
        `if`: #{ contains: #{ `enum`: disabilityExclusiveValues } },
        then: #{ maxItems: 1 },
      }
    ]
  )
  disabilityStatus?: DisabilityStatus[];

  /** Select one. */
  @UI.label("Citizenship")
  citizenship?: Citizenship;
}

enum Gender {
  male: "Male",
  female: "Female",
  doNotWishToProvide: "Do Not Wish to Provide",
}

enum Race {
  americanIndianOrAlaskaNative: "American Indian or Alaska Native",
  asian: "Asian",
  blackOrAfricanAmerican: "Black or African American",
  nativeHawaiianOrOtherPacificIslander: "Native Hawaiian or Other Pacific Islander",
  white: "White",
  doNotWishToProvide: "Do Not Wish to Provide",
}

enum Ethnicity {
  hispanicOrLatino: "Hispanic or Latino",
  nonHispanicOrLatino: "Non-Hispanic or Latino",
  doNotWishToProvide: "Do Not Wish To Provide",
}

enum DisabilityStatus {
  hearing: "Hearing",
  visual: "Visual",
  mobilityOrthopedicImpairment: "Mobility/Orthopedic Impairment",
  other: "Other",
  none: "None",
  doNotWishToProvide: "Do Not Wish to Provide",
}

enum Citizenship {
  usCitizen: "US Citizen",
  permanentResident: "Permanent Resident",
  otherNonUsCitizen: "Other non-US Citizen",
  doNotWishToProvide: "Do Not Wish to Provide",
}
