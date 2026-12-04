import type { FormDiff, Recorded } from "../harness/model.ts";
import { nonemptyText } from "./agency-supplements.ts";

/** The two code lists the XSD types as free text. */
const CODE_LIST: Recorded = {
  category: "intentional",
  reason:
    "The XSD types this element as free text up to its length limit. The DAT gives it a list, so the form offers that list, and each value fits the limit.",
};

export const DIFF: FormDiff = {
  slug: "nifa-supplemental-information",
  xml: "xml-mapping",
  dat: {
    differingHelp: {
      "3-1": {
        plan: "Select the type of applicant.",
        source:
          "Pre-populated from the Application cover sheet. This field is required.",
        category: "gap",
        reason:
          "The DAT copies the type of applicant from the SF-424. Forms can't read each other's answers until #13669, so the applicant selects it, with the question bank's help.",
      },
      "4-1": {
        plan: "Select one of the following options if the type of applicant is H: Public/State Controlled Institution of Higher Education or X: Other (specify).",
        source:
          "Select one of the following options if the type of applicant is H: Public/State Controlled Institution of Higher or X: Other (specify).",
        category: "upstream",
        reason:
          "The DAT's help leaves “Education” out of type H's name. The form uses the full name, as the type of applicant list writes it.",
      },
    },
  },
  xsd: {
    differingRules: {
      "ApplicantTypeCode/minLength": { plan: null, source: 0, ...CODE_LIST },
      "ApplicantTypeCode/maxLength": { plan: null, source: 85, ...CODE_LIST },
      "AdditionalApplicantTypes/minLength": {
        plan: null,
        source: 0,
        ...CODE_LIST,
      },
      "AdditionalApplicantTypes/maxLength": {
        plan: null,
        source: 100,
        ...CODE_LIST,
      },
      ...nonemptyText(["ASAP_Recipient_Info/RecipientID"]),
    },
  },
};
