import type { FormDiff, Recorded } from "../harness/model.ts";
import { nonemptyText } from "./agency-supplements.ts";
import { REQUIRED_NOTE_HELP, TRAILING_PERIOD } from "./common.ts";

/** The primary, secondary, and tertiary project fields, asked as one list. */
const ONE_LIST: Recorded = {
  category: "intentional",
  reason:
    "The DAT asks for a primary, secondary, and tertiary project field, and enables each one after the previous one is answered. The form asks for one list of one to three fields, and the help explains that the first one selected is the primary field. The XML mapping writes ProjFieldCode, ProjFieldCode2, and ProjFieldCode3 from that list.",
};

/** A list that saves the label and writes the numeric code to the XML. */
const LABEL_FOR_CODE: Recorded = {
  category: "intentional",
  reason:
    'The DAT says to "only display text in form; save numeric value to xml data." The form saves the label, and the XML mapping converts it to the numeric code.',
};

const LIST_HELP =
  "Select up to three humanities fields that most closely match the project. The first field you select is the primary field.";

export const DIFF: FormDiff = {
  slug: "supplementary-cover-sheet-for-neh-state-councils",
  xml: "xml-mapping",
  dat: {
    differingLabels: {
      "3-1c": {
        plan: "If supplement, list current grant number(s)",
        source: "If supplement, list current grant number(s).",
        ...TRAILING_PERIOD,
      },
      "3-2": { plan: "Project Fields", source: "Primary field", ...ONE_LIST },
      "3-3": {
        plan: "Project Fields",
        source: "Secondary field (optional)",
        ...ONE_LIST,
      },
      "3-4": {
        plan: "Project Fields",
        source: "Tertiary field (optional)",
        ...ONE_LIST,
      },
    },
    differingHelp: {
      "1-1": {
        ...REQUIRED_NOTE_HELP,
        plan: "Enter the humanities fields of study that most closely matches the Project Director's major field of study.",
        source:
          "Enter the humanities fields of study that most closely matches the Project Director's major field of study. This field is required.",
      },
      "2-1": {
        ...REQUIRED_NOTE_HELP,
        plan: "Select the type that best describes your institution.",
        source:
          "Select the type that best describes your institution. This field is required.",
      },
      "3-1": {
        ...REQUIRED_NOTE_HELP,
        plan: "Select either New or Supplement to identify the application type.",
        source:
          "Select either New or Supplement to identify the application type. One selection is required.",
      },
      "3-2": {
        plan: LIST_HELP,
        source:
          "Select the humanities fields of study that most closely matches the project. This field is required.",
        ...ONE_LIST,
      },
      ...Object.fromEntries(
        ["3-3", "3-4"].map((field) => [
          field,
          {
            plan: LIST_HELP,
            source:
              "Select the humanities fields of study that most closely matches the project.",
            ...ONE_LIST,
          },
        ]),
      ),
    },
  },
  xsd: {
    differingRules: {
      ...nonemptyText(["ApplicationInfoGroup/SupGrantNumber"]),
      ...Object.fromEntries(
        ["ProjFieldCode", "ProjFieldCode2", "ProjFieldCode3"].map((element) => [
          `ApplicationInfoGroup/${element}/enumType`,
          { plan: null, source: "ProjFieldCodeType", ...LABEL_FOR_CODE },
        ]),
      ),
    },
  },
};
