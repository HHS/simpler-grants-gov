import { assuranceDiff } from "./assurances.ts";

export const DIFF = assuranceDiff(
  "assurances-for-construction-programs-sf-424d-mandatory",
  {
    signature: ["20-0", "Completed on submission to Grants.gov."],
    title: [
      "21-0",
      "Enter the title of the Certifying Official. This field is required.",
    ],
    organization: [
      "22-0",
      "Enter the Applicant Organization. This field is required.",
    ],
    date: ["23-0", "Completed on submission to Grants.gov."],
  },
  {
    title: "Enter the position title.",
    organization: "Enter the legal name of the organization.",
  },
  { copied: true, formVersionIdentifier: false },
);
