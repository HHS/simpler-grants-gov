import "./form.tsp";

namespace Forms.SF424BMandatory.Examples;

/** A complete form. Grants.gov fills in the signature and date. */
const form: SF424BMandatory = #{
  organizationName: "Lakeside County Health Department",
  signer: #{ title: "Health Officer" },
};
