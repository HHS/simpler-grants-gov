import "@typespec/json-schema";
import "simpler-forms";

import "#questions/types/yes-no.tsp";

using SimplerForms;

namespace Forms.ResearchAndRelatedOtherProjectInformation;

enum ExemptionNumber {
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
}

// requiredWhen checks one answer. Check involvement and exemption together so
// an earlier exemption or IRB answer cannot require a hidden follow-up.
@JsonSchema.extension(
  "allOf",
  #[
    #{
      `if`: #{
        required: #["involved", "exempt"],
        properties: #{
          involved: #{ `const`: true },
          exempt: #{ `const`: true },
        },
      },
      then: #{
        required: #["exemption_numbers"],
        properties: #{ exemption_numbers: #{ minItems: 1 } },
      },
    },
    #{
      `if`: #{
        required: #["involved", "exempt"],
        properties: #{
          involved: #{ `const`: true },
          exempt: #{ `const`: false },
        },
      },
      then: #{
        required: #["irb_pending"],
        `if`: #{
          required: #["irb_pending"],
          properties: #{ irb_pending: #{ `const`: false } },
        },
        then: #{ required: #["irb_approval_date"] },
      },
    }
  ]
)
model HumanSubjects {
  /** If activities involving human subjects are planned at any time during the proposed project at any performance site, check yes. Check yes, even if the proposed project is exempt from Regulations for the Protection of Human Subjects. If no, skip the rest of block 1. This field is required. */
  @UI.label("1. Are Human Subjects Involved?")
  involved: Questions.Types.YesNo;

  /** Indicate whether the project is exempt from Federal regulations. */
  @UI.label("Is the Project Exempt from Federal regulations?")
  @UI.enabled(When<Is<HumanSubjects.involved, "eq", true>>)
  @Validation.required(When<Is<HumanSubjects.involved, "eq", true>>)
  exempt?: Questions.Types.YesNo;

  /** If human subject activities are exempt from Federal regulations, provide the exemption numbers corresponding to one or more of the exemption categories. The eight categories of research that qualify for exemption from coverage by the regulations are defined in the Common Rule for the Protection of Human Subjects. */
  @UI.label("Exemption number")
  @UI.widget(Rendering.Widget.MultiSelect)
  @maxItems(8)
  @JsonSchema.uniqueItems
  @UI.enabled(When<Is<HumanSubjects.exempt, "eq", true>>)
  exemptionNumbers?: ExemptionNumber[];

  /** If IRB review is pending, check Yes. If IRB review is not pending, check No. */
  @UI.label("If no, is the IRB review Pending?")
  irbPending?: Questions.Types.YesNo;

  /** Enter the latest IRB approval date. Leave this blank if review is pending. */
  @UI.label("IRB Approval Date")
  @UI.enabled(When<Is<HumanSubjects.irbPending, "eq", false>>)
  irbApprovalDate?: plainDate;

  /** Enter the approved Federal Wide Assurance (FWA), Multiple Project Assurance (MPA), Single Project Assurance (SPA) Number or Cooperative Project Assurance Number that the applicant has on file with the Office for Human Research Protections, if available. If the applicant has a FWA number, enter the 8-digit number. Do not enter the FWA before the number. */
  @UI.label("Human Subject Assurance Number")
  @minLength(1)
  @maxLength(10)
  @UI.enabled(When<Is<HumanSubjects.involved, "eq", true>>)
  @UI.widget(Rendering.Widget.Text)
  assuranceNumber?: string;
}

// requiredWhen cannot check both animal use and IACUC review status.
@JsonSchema.extension(
  "if",
  #{
    required: #["used", "iacuc_pending"],
    properties: #{
      used: #{ `const`: true },
      iacuc_pending: #{ `const`: false },
    },
  }
)
@JsonSchema.extension(
  "then",
  #{ required: #["assurance_number", "iacuc_approval_date"] }
)
model AnimalUse {
  /** If activities involving vertebrate animals are planned at any time during the proposed project at any performance site, check yes. If no, skip the rest of block 2. This field is required. */
  @UI.label("2. Are Vertebrate Animals Used?")
  used: Questions.Types.YesNo;

  /** Indicate if an Institutional Animal Care and Use Committee (IACUC) review is pending. */
  @UI.label("Is the IACUC review Pending?")
  @Validation.required(When<Is<AnimalUse.used, "eq", true>>)
  iacucPending?: Questions.Types.YesNo;

  /** Enter the latest IACUC approval date. Leave this blank if review is pending. */
  @UI.label("IACUC Approval Date")
  @UI.enabled(When<Is<AnimalUse.iacucPending, "eq", false>>)
  iacucApprovalDate?: plainDate;

  /** Enter the federally approved animal welfare assurance number. */
  @UI.label("Animal Welfare Assurance Number")
  @minLength(1)
  @maxLength(9)
  @UI.widget(Rendering.Widget.Text)
  @UI.enabled(When<Is<AnimalUse.used, "eq", true>>)
  assuranceNumber?: string;
}

// requiredWhen cannot check both 4.a and 4.c. A previous Yes to 4.c
// should require details only while the project has an environmental impact.
@JsonSchema.extension(
  "if",
  #{
    required: #["answer", "assessment_or_exemption"],
    properties: #{
      answer: #{ `const`: true },
      assessment_or_exemption: #{
        required: #["answer"],
        properties: #{ answer: #{ `const`: true } },
      },
    },
  }
)
@JsonSchema.extension(
  "then",
  #{ properties: #{ assessment_or_exemption: #{ required: #["explanation"] } } }
)
model EnvironmentalImpact {
  /** Indicate if this project has an actual or potential impact - positive or negative - on the environment. This field is required. */
  @UI.label("4.a. Does this Project Have an Actual or Potential Impact - positive or negative - on the environment?")
  answer: Questions.Types.YesNo;

  /** Enter explanation of the actual or potential impact on the environment. */
  @UI.label("4.b. If yes, please explain")
  @minLength(1)
  @maxLength(55)
  @UI.widget(Rendering.Widget.Text)
  @UI.enabled(When<Is<EnvironmentalImpact.answer, "eq", true>>)
  @Validation.required(When<Is<EnvironmentalImpact.answer, "eq", true>>)
  explanation?: string;

  assessmentOrExemption?: AssessmentOrExemption;
}

model AssessmentOrExemption {
  /** Check yes or no. */
  @UI.label("4.c. If this project has an actual or potential impact on the environment, has an exemption been authorized or an environmental assessment (EA) or environmental impact statement (EIS) been performed?")
  answer?: Questions.Types.YesNo;

  /** Enter additional details about the EA or EIS. */
  @UI.label("4.d. If yes, please explain")
  @minLength(1)
  @maxLength(55)
  @UI.widget(Rendering.Widget.Text)
  @UI.enabled(When<Is<AssessmentOrExemption.answer, "eq", true>>)
  explanation?: string;
}

model HistoricSite {
  /** If any research performance site is designated or eligible to be designated as a historic place, if Yes, check the Yes box and then provide an explanation in the box provided in 5.a. Otherwise, check the No box. This field is required. */
  @UI.label("5. Is the research performance site designated, or eligible to be designated, as a historic place?")
  answer: Questions.Types.YesNo;

  /** If you checked the Yes box indicating any performance site is designated, or eligible to be designated, as a historic place, provide the explanation here. */
  @UI.label("5.a. If yes, please explain")
  @minLength(1)
  @maxLength(55)
  @UI.widget(Rendering.Widget.Text)
  @UI.enabled(When<Is<HistoricSite.answer, "eq", true>>)
  @Validation.required(When<Is<HistoricSite.answer, "eq", true>>)
  explanation?: string;
}

model InternationalActivities {
  /** Indicate whether this project involves activities outside of the United States or partnerships with international collaborators. This field is required. */
  @UI.label("6. Does this project involve activities outside of the United States or partnerships with international collaborators?")
  answer: Questions.Types.YesNo;

  /** Enter the countries with which international cooperative activities are involved. */
  @UI.label("6.a. If yes, identify countries")
  @minLength(1)
  @maxLength(55)
  @UI.widget(Rendering.Widget.Text)
  @UI.enabled(When<Is<InternationalActivities.answer, "eq", true>>)
  @Validation.required(When<Is<InternationalActivities.answer, "eq", true>>)
  countries?: string;

  /** Enter an explanation for involvement with outside entities (optional). */
  @UI.label("6.b. Optional Explanation")
  @minLength(1)
  @maxLength(55)
  @UI.widget(Rendering.Widget.Text)
  explanation?: string;
}
