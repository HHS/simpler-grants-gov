import "./form.tsp";

namespace Forms.SF424BIndividual.Examples;

/** A complete form. Grants.gov fills in the signature and date. */
const form: SF424BIndividual = #{
  organizationName: "Jordan Rivera",
  signer: #{ title: "Principal Investigator" },
};
