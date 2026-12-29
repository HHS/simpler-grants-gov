import "./form.tsp";
import "./choices.tsp";
namespace Forms.PhsFellowship.Examples;

const minimum: Fellowship = #{
  goals: "00000000-0000-0000-0000-000000000001",
  trainingActivities: "00000000-0000-0000-0000-000000000002",
  researchProjectAims: "00000000-0000-0000-0000-000000000003",
  researchProjectStrategy: "00000000-0000-0000-0000-000000000004",
  responsibleConductOfResearch: "00000000-0000-0000-0000-000000000005",
  vertebrateAnimalsUsed: false,
  humanStemCells: false,
  fieldOfTraining: FieldOfTrainingChoice.field100,
  hasNrsaSupport: false,
  concurrentSupport: false,
  isUsCitizenOrNational: true,
  tuition: #{ requested: FundingRequest.none },
  childcare: #{ requested: FundingRequest.none },
};

const withAppendix: Fellowship = #{
  ...minimum,
  appendix: #["00000000-0000-4000-8000-000000000836"],
};
