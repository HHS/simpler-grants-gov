import "./form.tsp";
namespace Forms.Phs398CoverPageSupplement.Examples;

const noIncomeOrStemCells: PhsCoverSupplementForm = #{
  incomeAnticipated: false,
  humanStemCells: false,
  humanFetalTissue: #{ involved: false },
};

const incomeAndRegistry: PhsCoverSupplementForm = #{
  incomeAnticipated: true,
  periods: #[
    #{
      budgetPeriod: 1,
      anticipatedAmount: "1250.50",
      sources: "Workshop registration",
    }
  ],
  humanStemCells: true,
  registryNumbers: #["0004"],
  humanFetalTissue: #{ involved: false },
};
