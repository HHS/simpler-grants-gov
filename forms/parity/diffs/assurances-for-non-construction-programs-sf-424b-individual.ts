import { assuranceDiff } from "./assurances.ts";

export const DIFF = assuranceDiff(
  "assurances-for-non-construction-programs-sf-424b-individual",
  {
    signature: ["19-0", "Completed on submission to Grants.gov."],
    title: [
      "19-1",
      "Enter the title of the official certifying that the applicant will comply with the requirements set forth in this assurance form. This field is required.",
    ],
    organization: [
      "19-2",
      "Enter the name of the applicant. This field is required.",
    ],
    date: ["19-3", "Completed on submission to Grants.gov."],
  },
  {
    title: "Enter the position title.",
    organization: "Enter the name of the applicant.",
  },
  { copied: false, formVersionIdentifier: false },
);
