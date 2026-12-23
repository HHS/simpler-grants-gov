import type { FormDiff, Recorded } from "../harness/model.ts";

/** The Data Management and Sharing Plan, which depends on the SF-424 (R&R)'s answer. */
const DATA_PLAN: Recorded = {
  category: "gap",
  reason:
    "The plan is optional for a pre-application on the SF-424 (R&R) and required otherwise. Forms can't read each other's answers until #13669, so the form requires it for every submission.",
};

/** A code whose length the XSD's pattern sets. */
const PATTERN_LENGTH: Recorded = {
  category: "intentional",
  reason:
    "The XSD limits the code with a pattern that fixes its length, and states no length of its own. The form uses the XSD's pattern alone.",
};

export const DIFF: FormDiff = {
  slug: "nsf-cover-page",
  xml: "xml-mapping",
  dat: {
    differingLabels: {
      "06-0": {
        plan: "* 6. Data Management and Sharing Plan",
        source: "6. Data Management and Sharing Plan",
        ...DATA_PLAN,
      },
    },
    differingRules: {
      "06-0/required": { plan: "yes", source: "no", ...DATA_PLAN },
      "02-4/maxLength": { plan: null, source: 6, ...PATTERN_LENGTH },
      "12-2/maxLength": { plan: null, source: 9, ...PATTERN_LENGTH },
      "05-1/maxOccurs": {
        plan: 100,
        source: 1,
        category: "upstream",
        reason:
          "The DAT counts the multi-file control once. The XSD's attachment group holds up to 100 files.",
      },
    },
  },
  xsd: {
    differingRules: {
      "Data-Management-Plan/required": {
        plan: "yes",
        source: "no",
        ...DATA_PLAN,
      },
    },
  },
};
