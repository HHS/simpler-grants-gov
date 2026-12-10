import "./form.tsp";

namespace Forms.SF424D.Examples;

/** A complete form. Grants.gov fills in the signature and date. */
const form: SF424D = #{
  organizationName: "Riverside Water Authority",
  signer: #{ title: "General Manager" },
};
