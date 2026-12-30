namespace Forms.Phs398ModularBudget.Examples;

const onePeriod = #{
  periods: #[#{ directCostsLessConsortiumIndirect: ModularAmount.one }],
};

const twoPeriods = #{
  periods: #[
    #{
      startDate: plainDate.fromISO("2027-07-01"),
      endDate: plainDate.fromISO("2028-06-30"),
      directCostsLessConsortiumIndirect: ModularAmount.ten,
      consortiumIndirect: "5000.00",
      indirectCosts: #[
        #{
          type: "Modified Total Direct Costs",
          rate: "50.00",
          base: "150000.00",
          fundsRequested: "75000.00",
        },
        #{
          type: "Off-site",
          rate: "25.00",
          base: "50000.00",
          fundsRequested: "12500.00",
        }
      ],
      cognizantAgency: "Example Agency, Sam Lee, 202-555-0141",
      agreementDate: plainDate.fromISO("2026-05-01"),
    },
    #{
      startDate: plainDate.fromISO("2028-07-01"),
      endDate: plainDate.fromISO("2029-06-30"),
      directCostsLessConsortiumIndirect: ModularAmount.four,
      indirectCosts: #[
        #{
          type: "Salary & Wages",
          rate: "30.00",
          base: "60000.00",
          fundsRequested: "18000.00",
        }
      ],
    }
  ],
  justifications: #{
    personnel: "00000000-0000-4000-8000-000000004031",
    consortium: "00000000-0000-4000-8000-000000004032",
    additionalNarrative: "00000000-0000-4000-8000-000000004033",
  },
};
