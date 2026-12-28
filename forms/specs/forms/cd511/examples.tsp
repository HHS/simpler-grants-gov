import "./form.tsp";

namespace Forms.CD511.Examples;

/** An award number, without a project name. */
const awardNumber: CD511 = #{
  organizationName: "Coastal Fisheries Institute",
  awardNumber: "NA26NOS4200123",
  signer: #{
    name: #{ firstName: "Jonah", lastName: "Reed" },
    title: "Certifying Official",
  },
};

/** A project name, without an award number. */
const projectName: CD511 = #{
  organizationName: "Coastal Fisheries Institute",
  projectName: "Estuary Habitat Restoration",
  signer: #{
    name: #{
      prefix: "Ms.",
      firstName: "Avery",
      middleName: "Rae",
      lastName: "Pine",
    },
    title: "Executive Director",
  },
};
