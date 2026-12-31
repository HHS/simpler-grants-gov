import "./form.tsp";

namespace Forms.NSFCoverPage.Examples;

/** A GOALI proposal from a returning PI, with a mentoring plan. */
const goali: NSFCoverPage = #{
  opportunity: #{
    number: "PD-24-1234",
    closingDate: plainDate.fromISO("2027-02-15"),
  },
  unit: #{
    divisionCode: "CMMI",
    divisionName: "Civil, Mechanical & Mfg",
    programCode: "1504",
    programName: "GOALI",
  },
  currentOrPreviousPI: true,
  otherInformation: #{ offSiteResearch: true },
  attachments: #{
    dataManagementPlan: "11111111-1111-4111-8111-111111111111",
    mentoringPlan: "22222222-2222-4222-8222-222222222222",
    goaliLetter: "33333333-3333-4333-8333-333333333333",
  },
  proposalType: NSFProposalType.GOALI,
  aorNsfId: "000123456",
};

/** An EAGER proposal that may affect tribal resources. */
const eagerWithTribalImpacts: NSFCoverPage = #{
  opportunity: #{
    number: "PD-24-5678",
    closingDate: plainDate.fromISO("2027-03-01"),
  },
  unit: #{ divisionCode: "EAR", programCode: "157Y00" },
  otherInformation: #{ beginningInvestigator: true, tribalImpacts: true },
  attachments: #{
    singleCopyDocuments: #["44444444-4444-4444-8444-444444444444"],
    dataManagementPlan: "55555555-5555-4555-8555-555555555555",
    concurrenceEmail: "66666666-6666-4666-8666-666666666666",
    tribalImpacts1: "77777777-7777-4777-8777-777777777777",
  },
  proposalType: NSFProposalType.EAGER,
  aorNsfId: "A1B2C3D4E",
};
