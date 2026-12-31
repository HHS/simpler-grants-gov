import "./form.tsp";

using Questions.Humanities;

namespace Forms.NEHStateCouncils.Examples;

/** A new application with one project field. */
const newApplication: NEHStateCouncilsCoverSheet = #{
  contacts: #{
    projectDirector: #{
      fieldOfStudy: FieldOfStudy.otherMuseumStudiesOrHistoricalPreservation,
    },
  },
  applicant: #{ type: NEHStateCouncil.alabamaHumanitiesFoundation },
  application: #{ applicationType: NEHApplicationType.new },
  classification: #{ disciplines: #[Discipline.historyUSHistory] },
};

/** A supplement to a current grant, with a primary, secondary and tertiary field. */
const supplement: NEHStateCouncilsCoverSheet = #{
  contacts: #{
    projectDirector: #{
      fieldOfStudy: FieldOfStudy.literatureAmericanLiterature,
    },
  },
  applicant: #{ type: NEHStateCouncil.calHumanities },
  application: #{
    applicationType: NEHApplicationType.supplement,
    priorAwardNumber: "SO-123456-26",
  },
  classification: #{
    disciplines: #[
      Discipline.literatureAmericanLiterature,
      Discipline.historyUSHistory,
      Discipline.artsGeneral
    ],
  },
};
