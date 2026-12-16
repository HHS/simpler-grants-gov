import "./form.tsp";

namespace Forms.SF424B.Examples;

/** A complete form. Grants.gov fills in the signature and date. */
const form: SF424B = #{
  organizationName: "Springfield University",
  signer: #{ title: "Director, Sponsored Programs" },
};
