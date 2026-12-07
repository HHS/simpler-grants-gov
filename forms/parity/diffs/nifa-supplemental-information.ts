import type { FormDiff, Recorded } from "../harness/model.ts";
import { nonemptyText } from "./agency-supplements.ts";
import {
  numberInSection,
  PREFILLED_HELP,
  REQUIRED_NOTE_HELP,
  SHARED_HELP,
} from "./common.ts";

/** Two code lists that the XSD treats as free text. */
const CODE_LIST: Recorded = {
  category: "intentional",
  reason:
    "The XSD treats this element as free text with a length limit, but the DAT has a fixed list of options. The form uses the DAT's list, and every option fits within the limit.",
};

/** The hidden `cover_sheet_has_applicant_type` flag that locks the type of applicant. */
const COVER_SHEET_FLAG: Recorded = {
  category: "intentional",
  reason:
    "Prefill sets this hidden field to true when the cover sheet already has the type of applicant, which makes the copied answer read-only. It isn't written to the XML.",
};

/** The supplemental applicant type checkboxes, asked as one checkbox group. */
const SUPPLEMENTAL_TYPE: Recorded = {
  category: "intentional",
  reason:
    "The DAT asks twelve separate checkboxes. The form asks them as one checkbox group and saves the checked types as a list. The XML mapping writes a Yes element for each checked type.",
};

export const DIFF: FormDiff = {
  slug: "nifa-supplemental-information",
  xml: "xml-mapping",
  dat: {
    absentFromPlan: Object.fromEntries(
      Array.from({ length: 12 }, (_, i) => [
        `5-${String(i + 2).padStart(2, "0")}`,
        SUPPLEMENTAL_TYPE,
      ]),
    ),
    differingLabels: {
      "7-1": numberInSection("Key Words", "7. Key Words"),
      "8-1": numberInSection(
        "Does the research described in this proposal include dual use research of concern or potentially dangerous gain of function research?",
        "8. Does the research described in this proposal include dual use research of concern or potentially dangerous gain of function research?",
      ),
      "9-1": numberInSection(
        "Conflict of Interest List",
        "9. Conflict of Interest List",
      ),
    },
    differingHelp: {
      "1-2": {
        ...REQUIRED_NOTE_HELP,
        plan: "Pre-populated from the Application cover sheet.",
        source:
          "Pre-populated from the Application cover sheet. This field is required.",
      },
      "1-3": {
        ...REQUIRED_NOTE_HELP,
        plan: "Pre-populated from the Application cover sheet.",
        source:
          "Pre-populated from the Application cover sheet. This field is required.",
      },
      "2-2": {
        ...REQUIRED_NOTE_HELP,
        plan: "Enter the name of the program to which you are applying exactly as instructed in the full announcement.",
        source:
          "Enter the name of the program to which you are applying exactly as instructed in the full announcement. This field is required.",
      },
      "2-3": {
        ...REQUIRED_NOTE_HELP,
        plan: "Enter the program code to which you are applying exactly as instructed in the full announcement. This code is used to route proposals within the agency.",
        source:
          "Enter the program code to which you are applying exactly as instructed in the full announcement. This code is used to route proposals within the agency. This field is required.",
      },
      "6-1": {
        ...REQUIRED_NOTE_HELP,
        plan: "If the legal applicant has an ASAP ID select yes. If it does not select no.",
        source:
          "If the legal applicant has an ASAP ID select yes. If it does not select no. This field is required.",
      },
      "7-1": {
        ...REQUIRED_NOTE_HELP,
        plan: "Enter the most relevant key words which describe the proposed project.",
        source:
          "Enter the most relevant key words which describe the proposed project. This field is required.",
      },
      "8-1": {
        ...SHARED_HELP,
        plan: "Select Yes or No.",
        source: "This field is required.",
      },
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
        category: "intentional",
        reason:
          "The DAT's help shortens type H's name and leaves out “Education.” The form uses the full name from the DAT's type of applicant list.",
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
