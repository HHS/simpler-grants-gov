import type { FormDiff, Recorded } from "../harness/model.ts";
import { nonemptyText } from "./agency-supplements.ts";
import { COUNCIL, FIELD_OF_STUDY } from "./neh-codes.ts";

/** The primary, secondary and tertiary project fields, which the form asks as one list. */
const ONE_LIST: Recorded = {
  category: "intentional",
  reason:
    "The DAT asks a primary, a secondary and a tertiary project field, each enabled once the one before is answered. The form asks one list of one to three fields, and its help says the first field selected is the primary one. The XML mapping writes ProjFieldCode, ProjFieldCode2 and ProjFieldCode3 from it.",
};

/** A list whose label the form stores, and whose code the XML mapping writes. */
const LABEL_FOR_CODE: Recorded = {
  category: "intentional",
  reason:
    'The DAT asks the form to "only display text in form; save numeric value to xml data". The form stores the label, and the XML mapping writes the code with $match.',
};

const LIST_HELP =
  "Select up to three humanities fields that most closely match the project. The first field you select is the primary field.";

export const DIFF: FormDiff = {
  slug: "supplementary-cover-sheet-for-neh-state-councils",
  xml: "xml-mapping",
  dat: {
    differingLabels: {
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
  jsonSchemaVsXsd: {
    differingRules: {
      "contacts.project_director.field_of_study/enum": {
        plan: FIELD_OF_STUDY.labels,
        source: FIELD_OF_STUDY.codes,
        ...LABEL_FOR_CODE,
      },
      "applicant.type/enum": {
        plan: COUNCIL.labels,
        source: COUNCIL.codes,
        ...LABEL_FOR_CODE,
      },
    },
  },
};
