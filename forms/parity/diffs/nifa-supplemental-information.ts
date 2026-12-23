import type { FormDiff, Recorded } from "../harness/model.ts";
import { nonemptyText } from "./agency-supplements.ts";
import { PREFILLED_HELP } from "./common.ts";

/** The two code lists the XSD types as free text. */
const CODE_LIST: Recorded = {
  category: "intentional",
  reason:
    "The XSD types this element as free text up to its length limit. The DAT gives it a list, so the form offers that list, and each value fits the limit.",
};

/** The hidden `cover_sheet_has_applicant_type` field, which makes the type of applicant read-only. */
const COVER_SHEET_FLAG: Recorded = {
  category: "intentional",
  reason:
    "Prefill sets this hidden field to true when the cover sheet has the type of applicant, which makes the copied answer read-only. The XML leaves it out.",
};

export const DIFF: FormDiff = {
  slug: "nifa-supplemental-information",
  xml: "xml-mapping",
  dat: {
    differingHelp: {
      "3-1": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, select the type of applicant.",
        source:
          "Pre-populated from the Application cover sheet. This field is required.",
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
  jsonSchema: {
    absentFromPlan: { cover_sheet_has_applicant_type: COVER_SHEET_FLAG },
  },
  xmlMappingVsJsonSchema: {
    absentFromPlan: { cover_sheet_has_applicant_type: COVER_SHEET_FLAG },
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
