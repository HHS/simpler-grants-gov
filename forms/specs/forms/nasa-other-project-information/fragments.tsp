import "@typespec/json-schema";
import "simpler-forms";

import "#questions/types/yes-no.tsp";

using SimplerForms;

namespace Forms.NasaOtherProjectInformation;

// F303 names each project year separately. Skipping year 2 must not move FY3 to FY2.
// requiredWhen checks one field. Years 2–6 also need a fiscal year selection,
// and a previous selection must not require effort after a change to No.
@JsonSchema.extension(
  "if",
  #{ properties: #{ answer: #{ `const`: true } }, required: #["answer"] }
)
@JsonSchema.extension(
  "then",
  #{
    required: #["fiscal_year1", "full_time_equivalents1"],
    allOf: #[
      #{
        `if`: #{ required: #["fiscal_year2"] },
        then: #{ required: #["full_time_equivalents2"] },
      },
      #{
        `if`: #{ required: #["fiscal_year3"] },
        then: #{ required: #["full_time_equivalents3"] },
      },
      #{
        `if`: #{ required: #["fiscal_year4"] },
        then: #{ required: #["full_time_equivalents4"] },
      },
      #{
        `if`: #{ required: #["fiscal_year5"] },
        then: #{ required: #["full_time_equivalents5"] },
      },
      #{
        `if`: #{ required: #["fiscal_year6"] },
        then: #{ required: #["full_time_equivalents6"] },
      }
    ],
  }
)
model CivilService {
  @UI.label("1. Will NASA civil service personnel work on this project?")
  answer: Questions.Types.YesNo;

  /** Select 1st project Fiscal Year. */
  @UI.label("Fiscal Year 1")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear1?: FiscalYear;

  /** Enter the number of FTE's for 1st project year. */
  @UI.label("NASA effort (FTE) for fiscal year 1")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
  fullTimeEquivalents1?: FullTimeEquivalents;

  /** Select 2nd project Fiscal Year. */
  @UI.label("Fiscal Year 2")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear2?: FiscalYear;

  /** Enter the number of FTE's for 2nd project year. */
  @UI.label("NASA effort (FTE) for fiscal year 2")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
  fullTimeEquivalents2?: FullTimeEquivalents;

  /** Select 3rd project Fiscal Year. */
  @UI.label("Fiscal Year 3")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear3?: FiscalYear;

  /** Enter the number of FTE's for 3rd project year. */
  @UI.label("NASA effort (FTE) for fiscal year 3")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
  fullTimeEquivalents3?: FullTimeEquivalents;

  /** Select 4th project Fiscal Year. */
  @UI.label("Fiscal Year 4")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear4?: FiscalYear;

  /** Enter the number of FTE's for 4th project year. */
  @UI.label("NASA effort (FTE) for fiscal year 4")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
  fullTimeEquivalents4?: FullTimeEquivalents;

  /** Select 5th project Fiscal Year. */
  @UI.label("Fiscal Year 5")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear5?: FiscalYear;

  /** Enter the number of FTE's for 5th project year. */
  @UI.label("NASA effort (FTE) for fiscal year 5")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
  fullTimeEquivalents5?: FullTimeEquivalents;

  /** Select 6th project Fiscal Year. */
  @UI.label("Fiscal Year 6")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
  @UI.widget(Rendering.Widget.Select)
  fiscalYear6?: FiscalYear;

  /** Enter the number of FTE's for 6th project year. */
  @UI.label("NASA effort (FTE) for fiscal year 6")
  @UI.enabled(When<Is<CivilService.answer, "eq", true>>)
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
@pattern("^[0-9]{1,5}([.][0-9]{1,2})?$")
scalar FullTimeEquivalents extends string;

model HistoricImpact {
  @UI.label("2. Does this project have the potential to affect historic, archeological, or traditional cultural sites (such as Native American burial or ceremonial grounds) or historic objects (such as an historic aircraft or spacecraft)?")
  answer: Questions.Types.YesNo;

  /** Enter the explanation. */
  @UI.label("2.a. If Yes, please explain")
  @UI.enabled(When<Is<HistoricImpact.answer, "eq", true>>)
  @Validation.required(When<Is<HistoricImpact.answer, "eq", true>>)
  @UI.widget(Rendering.Widget.TextArea)
  @minLength(1)
  @maxLength(2000)
  explanation?: string;
}

enum InternationalRole {
  principalInvestigator: "PI",
  coInvestigator: "Co-I",
  collaborator: "Collaborator",
  equipment: "Equipment",
  facility: "Facility",
}

model InternationalParticipation {
  @UI.label("3. Does this proposed project involve any international participation, either a proposal submitted by a non-U.S. organization or a proposal from a U.S. organization with support from a non-U.S. organization in the form of participants, facilities, equipment, etc.")
  answer: Questions.Types.YesNo;

  /** If the project involves international participation, select at least one. */
  @UI.label("3.a. International participation role")
  @UI.enabled(When<Is<InternationalParticipation.answer, "eq", true>>)
  @Validation.required(When<Is<InternationalParticipation.answer, "eq", true>>)
  @Validation.constraints(
    #{ minItems: 1 },
    When<Is<InternationalParticipation.answer, "eq", true>>
  )
  @maxItems(5)
  @JsonSchema.extension("uniqueItems", true)
  @UI.widget(Rendering.Widget.MultiSelect)
  roles?: InternationalRole[];

  /** Enter the explanation. */
  @UI.label("3.b. If Yes, please explain")
  @UI.enabled(When<Is<InternationalParticipation.answer, "eq", true>>)
  @Validation.required(When<Is<InternationalParticipation.answer, "eq", true>>)
  @UI.widget(Rendering.Widget.TextArea)
  @minLength(1)
  @maxLength(2000)
  explanation?: string;
}
