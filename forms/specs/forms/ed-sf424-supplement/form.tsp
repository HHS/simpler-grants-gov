import "form-library-xml";
import "simpler-forms";
import "simpler-forms-sgg";

import "#forms/index.tsp";

import "./examples.tsp";
import "./fragments.tsp";

using SimplerForms;

namespace Forms.EDSF424Supplement;

// The data only: how an applicant is shown it is `EDSF424SupplementLayout`, in layout.tsp.
/** U.S. Department of Education Supplemental Information for the SF-424, Grants.gov version 4.1. */
@Meta.form(#{ id: "ed-sf424-supplement", formName: "ED SF424 Supplement" })
@GrantsGov.form(#{
  legacyFormId: 845,
  shortFormName: "ED_SF424_Supplement_4_1",
  formVersion: "4.1",
  agencyCode: "SGG",
  ombNumber: "1894-0007",
  expirationDate: "2029-06-30",
})
@Sgg.sync(#{
  instructions: "917cee14-5a14-49fb-b5b6-bcba0757f188",
  xml: "mapping",
})
@example(Examples.exemptResearch, #{ title: "Exempt human subjects research" })
@example(Examples.minimal, #{ title: "No human subjects research" })
model EDSF424Supplement {
  contacts: EDContacts;
  identifiers?: EDIdentifiers;
  gepaAssurance: EDGepaAssurance;
  newPotentialGrantee: EDNewPotentialGrantee;
  humanSubjects: EDHumanSubjects;
  babaa?: EDBabaa;
}
