namespace Forms.Phs398TrainingBudget.Examples;

const twoPeriods = #{
  organization: #{
    uei: "AB12CD34EF56",
    name: "Riverbend Research Cooperative",
  },
  budgetType: BudgetType.Project,
  periods: #[
    #{
      startDate: plainDate.fromISO("2027-01-01"),
      endDate: plainDate.fromISO("2027-12-31"),
      undergraduate: #{
        fullTime: 2,
        shortTerm: 0,
        stipends: "12500.25",
        tuitionAndFees: "240.50",
      },
      predocSingleDegree: #{ fullTime: 2 },
      predocDualDegree: #{ fullTime: 3 },
      otherDirectCosts: #{ traineeTravel: "1850.75" },
    },
    #{
      startDate: plainDate.fromISO("2028-01-01"),
      endDate: plainDate.fromISO("2028-12-31"),
      undergraduate: #{
        fullTime: 1,
        stipends: "550.75",
        tuitionAndFees: "90.50",
      },
    }
  ],
  justification: "00000000-0000-4000-8000-000000008005",
};
