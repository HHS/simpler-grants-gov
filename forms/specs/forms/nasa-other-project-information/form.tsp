import "@typespec/json-schema";
import "form-library-xml";
import "simpler-forms";

import "#forms/index.tsp";
import "#questions/types/attachment.tsp";
import "#questions/types/yes-no.tsp";

import "./examples.tsp";

using SimplerForms;

namespace Forms.NasaOtherProjectInformation;

@Sgg.sync(#{ xml: "mapping" })
@Meta.form(#{
  id: "nasa-other-project-information",
  formName: "NASA – Other Project Information",
})
@GrantsGov.form(#{
  legacyFormId: 303,
  shortFormName: "NASA_OtherProjectInformation",
  formVersion: "1.0",
  agencyCode: "SGG",
  ombNumber: "2700-0092",
  expirationDate: "2026-09-30",
})
@example(Examples.noFollowUps, #{ title: "No follow-up questions apply" })
@example(
  Examples.withFollowUps,
  #{ title: "NASA participation, explanations and attachments" }
)
model NasaOtherProjectInformation {
  civilService: CivilService;
  historicImpact: HistoricImpact;
  internationalParticipation: InternationalParticipation;

  /** Attach a PDF using the template provided by NASA, if applicable. */
  @UI.label("Program Specific Data")
  programSpecificData?: Questions.Types.Attachment;

  /** PDF format is recommended. */
  @UI.label("5. Appendices")
  @UI.widget(Rendering.Widget.AttachmentArray)
  @maxItems(100)
  appendices?: Questions.Types.Attachment[];

  /** PDF format is recommended. */
  @UI.label("6. Non-U.S. Organization Letters of Endorsement")
  @UI.widget(Rendering.Widget.AttachmentArray)
  @maxItems(100)
  endorsementLetters?: Questions.Types.Attachment[];

  /** PDF format is recommended. */
  @UI.label("7. IRB & ACUC Letters")
  @UI.widget(Rendering.Widget.AttachmentArray)
  @maxItems(100)
  irbAndAcucLetters?: Questions.Types.Attachment[];
}

// DAT 2-2 through 2-7. The first fiscal year and FTE are required on Yes.
// For the other rows, entering a year requires its FTE.
@JsonSchema.extension(
  "if",
  #{
    properties: #{ personnel_participate: #{ `const`: true } },
    required: #["personnel_participate"],
  }
)
@JsonSchema.extension(
  "then",
  #{
    required: #["fiscal_year1", "full_time_equivalents1"],
    dependentRequired: #{
      fiscal_year2: #["full_time_equivalents2"],
      fiscal_year3: #["full_time_equivalents3"],
      fiscal_year4: #["full_time_equivalents4"],
      fiscal_year5: #["full_time_equivalents5"],
      fiscal_year6: #["full_time_equivalents6"],
    },
  }
)
model CivilService {
  @UI.label("1. Will NASA civil service personnel work on this project?")
  personnelParticipate: Questions.Types.YesNo;

  @UI.label("Fiscal year 1")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear1?: FiscalYear;

  @UI.label("Full-time equivalents (FTE) for fiscal year 1")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  fullTimeEquivalents1?: FullTimeEquivalents;

  @UI.label("Fiscal year 2")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear2?: FiscalYear;

  @UI.label("Full-time equivalents (FTE) for fiscal year 2")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  fullTimeEquivalents2?: FullTimeEquivalents;

  @UI.label("Fiscal year 3")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear3?: FiscalYear;

  @UI.label("Full-time equivalents (FTE) for fiscal year 3")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  fullTimeEquivalents3?: FullTimeEquivalents;

  @UI.label("Fiscal year 4")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear4?: FiscalYear;

  @UI.label("Full-time equivalents (FTE) for fiscal year 4")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  fullTimeEquivalents4?: FullTimeEquivalents;

  @UI.label("Fiscal year 5")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear5?: FiscalYear;

  @UI.label("Full-time equivalents (FTE) for fiscal year 5")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  fullTimeEquivalents5?: FullTimeEquivalents;

  @UI.label("Fiscal year 6")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear6?: FiscalYear;

  @UI.label("Full-time equivalents (FTE) for fiscal year 6")
  @UI.enabledWhen(CivilService.personnelParticipate, true)
  fullTimeEquivalents6?: FullTimeEquivalents;
}

// Published Grants.gov FYDataType v1.0. A blank selection is an absent value.
enum FiscalYear {
  year2006: "2006",
  year2007: "2007",
  year2008: "2008",
  year2009: "2009",
  year2010: "2010",
  year2011: "2011",
  year2012: "2012",
  year2013: "2013",
  year2014: "2014",
  year2015: "2015",
  year2016: "2016",
  year2017: "2017",
  year2018: "2018",
  year2019: "2019",
  year2020: "2020",
  year2021: "2021",
}

// A decimal string preserves the applicant's precision without floating-point rounding.
/** Enter the total NASA effort with up to two decimal places. */
@pattern("^[0-9]{1,5}([.][0-9]{1,2})?$")
scalar FullTimeEquivalents extends string;

model HistoricImpact {
  @UI.label("2. Does this project have the potential to affect historic, archeological, or traditional cultural sites (such as Native American burial or ceremonial grounds) or historic objects (such as a historic aircraft or spacecraft)?")
  couldAffectHistoricSitesOrObjects: Questions.Types.YesNo;

  /** Explain the potential impact. */
  @UI.label("2.a. Explanation")
  @UI.enabledWhen(HistoricImpact.couldAffectHistoricSitesOrObjects, true)
  @Validation.requiredWhen(
    HistoricImpact.couldAffectHistoricSitesOrObjects,
    true
  )
  @UI.widget(Rendering.Widget.TextArea)
  @minLength(1)
  @maxLength(2000)
  explanation?: string;
}

// DAT 4-1. An unchecked box may be omitted or false. Only true counts as selected.
@JsonSchema.extension(
  "if",
  #{
    properties: #{ has_international_participation: #{ `const`: true } },
    required: #["has_international_participation"],
  }
)
@JsonSchema.extension(
  "then",
  #{
    required: #["explanation"],
    anyOf: #[
      #{
        properties: #{ principal_investigator: #{ `const`: true } },
        required: #["principal_investigator"],
      },
      #{
        properties: #{ co_investigator: #{ `const`: true } },
        required: #["co_investigator"],
      },
      #{
        properties: #{ collaborator: #{ `const`: true } },
        required: #["collaborator"],
      },
      #{
        properties: #{ equipment: #{ `const`: true } },
        required: #["equipment"],
      },
      #{
        properties: #{ facility: #{ `const`: true } },
        required: #["facility"],
      }
    ],
  }
)
model InternationalParticipation {
  @UI.label("3. Does this proposed project involve any international participation, either a proposal submitted by a non-U.S. organization or a proposal from a U.S. organization with support from a non-U.S. organization in the form of participants, facilities, equipment, etc.?")
  hasInternationalParticipation: Questions.Types.YesNo;

  @UI.label("PI")
  @UI.enabledWhen(
    InternationalParticipation.hasInternationalParticipation,
    true
  )
  @UI.widget(Rendering.Widget.Checkbox)
  principalInvestigator?: boolean;

  @UI.label("Co-I")
  @UI.enabledWhen(
    InternationalParticipation.hasInternationalParticipation,
    true
  )
  @UI.widget(Rendering.Widget.Checkbox)
  coInvestigator?: boolean;

  @UI.label("Collaborator")
  @UI.enabledWhen(
    InternationalParticipation.hasInternationalParticipation,
    true
  )
  @UI.widget(Rendering.Widget.Checkbox)
  collaborator?: boolean;

  @UI.label("Equipment")
  @UI.enabledWhen(
    InternationalParticipation.hasInternationalParticipation,
    true
  )
  @UI.widget(Rendering.Widget.Checkbox)
  equipment?: boolean;

  @UI.label("Facility")
  @UI.enabledWhen(
    InternationalParticipation.hasInternationalParticipation,
    true
  )
  @UI.widget(Rendering.Widget.Checkbox)
  facility?: boolean;

  /** Explain the international participation. */
  @UI.label("3.b. Explanation")
  @UI.enabledWhen(
    InternationalParticipation.hasInternationalParticipation,
    true
  )
  @UI.widget(Rendering.Widget.TextArea)
  @minLength(1)
  @maxLength(2000)
  explanation?: string;
}
