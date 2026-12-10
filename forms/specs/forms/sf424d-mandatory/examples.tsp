import "./form.tsp";

namespace Forms.SF424DMandatory.Examples;

/** A complete form. Grants.gov fills in the signature and date. */
const form: SF424DMandatory = #{
  organizationName: "Northfield Transit District",
  signer: #{ title: "Chief Executive Officer" },
};
