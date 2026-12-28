import "./form.tsp";

namespace Forms.SF424BRR.Examples;

/** A complete form. Grants.gov fills in the signature and date. */
const form: SF424BRR = #{
  organizationName: "Harbor Research Institute",
  signer: #{ title: "Executive Director" },
};
