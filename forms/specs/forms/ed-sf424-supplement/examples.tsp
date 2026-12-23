import "./form.tsp";

namespace Forms.EDSF424Supplement.Examples;

const director = #{
  name: #{ prefix: "Dr.", firstName: "Maria", lastName: "Chen" },
  levelOfEffort: 25,
  address: #{
    street1: "400 Maryland Ave SW",
    city: "Washington",
    state: Questions.Types.StateCode.DC,
    zipCode: "202020001",
    country: Questions.Types.CountryCode.USA,
  },
  phone: "202-555-0101",
  email: "maria.chen@example.edu",
};

/** A new potential grantee whose research is all exempt, subject to BABAA. */
const exemptResearch: EDSF424Supplement = #{
  contacts: #{
    projectDirector: #{ ...director, alternateEmail: "mchen@example.org" },
  },
  identifiers: #{ opeId: "00123400" },
  gepaAssurance: #{ assured: true, pageNumbers: "8-9" },
  newPotentialGrantee: #{ answer: EDNewPotentialGranteeAnswer.yes },
  compliance: #{
    humanSubjects: #{
      involved: true,
      exempt: true,
      exemptions: #{ exemption1: true, exemption4: true },
    },
  },
  babaa: #{
    applicability: EDBabaaApplicability.subject,
    construction: true,
    pageNumbers: "12-14",
  },
};

/** Only the answers the form requires. */
const minimal: EDSF424Supplement = #{
  contacts: #{ projectDirector: director },
  gepaAssurance: #{ assured: true, pageNumbers: "5" },
  newPotentialGrantee: #{ answer: EDNewPotentialGranteeAnswer.notApplicable },
  compliance: #{ humanSubjects: #{ involved: false } },
};
