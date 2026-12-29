import type { FormDiff, Recorded } from "../harness/model.ts";
import { numberInSection, REQUIRED_NOTE_HELP } from "./common.ts";

/** The Data Management and Sharing Plan, required unless the SF-424 (R&R) is a pre-application. */
const DATA_PLAN: Recorded = {
  category: "gap",
  reason:
    "The data management plan is optional for SF-424 (R&R) pre-applications and required for everything else. The form requires it for every submission until #13669 lets it check the SF-424 (R&R) submission type.",
};

/** A code with a fixed length set by the XSD's pattern. */
const PATTERN_LENGTH: Recorded = {
  category: "gap",
  reason:
    "The DAT and the XSD agree on the code's length, and the form enforces it with the XSD's pattern. The harness can't read a length from a pattern yet.",
};

export const DIFF: FormDiff = {
  slug: "nsf-cover-page",
  xml: "xml-mapping",
  dat: {
    differingLabels: {
      "06-0": {
        ...numberInSection(
          "* Data Management and Sharing Plan",
          "6. Data Management and Sharing Plan",
          DATA_PLAN.reason,
        ),
        category: DATA_PLAN.category,
      },
      "05-1": numberInSection(
        "Additional Single-Copy Documents",
        "5. Additional Single-Copy Documents",
      ),
      "11-0": numberInSection(
        "Type of Proposal (select one)",
        "11. Type of Proposal (select one)",
      ),
    },
    differingHelp: {
      "01-1": {
        ...REQUIRED_NOTE_HELP,
        plan: "Pre-populated by Grants.gov.",
        source: "Pre-populated by Grants.gov. This field is required.",
      },
      "01-2": {
        ...REQUIRED_NOTE_HELP,
        plan: "Closing date for this proposal, pre-populated by Grants.gov.",
        source:
          "Closing date for this proposal, pre-populated by Grants.gov. This field is required.",
      },
      "02-2": {
        ...REQUIRED_NOTE_HELP,
        plan: "Enter the NSF division code for this funding opportunity.",
        source:
          "Enter the NSF division code for this funding opportunity. This is a required field.",
      },
      "02-4": {
        ...REQUIRED_NOTE_HELP,
        plan: "Enter the NSF program code for this funding opportunity.",
        source:
          "Enter the NSF program code for this funding opportunity. This is a required field.",
      },
      "10-1": {
        ...REQUIRED_NOTE_HELP,
        plan: "Attach PDF file for the Potential Impacts on Tribal Nations - Attachment 1.",
        source:
          "Attach PDF file for the Potential Impacts on Tribal Nations - Attachment 1. This field is required.",
      },
      "11-0": {
        ...REQUIRED_NOTE_HELP,
        plan: "Select one.",
        source: "Select one. This field is required.",
      },
      "12-2": {
        ...REQUIRED_NOTE_HELP,
        plan: "Provide the 9 character NSF ID associated with the AOR for this application.",
        source:
          "Provide the 9 character NSF ID associated with the AOR for this application. This field is required.",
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
          "The DAT counts the multi-file upload as one field, but the XSD's attachment group allows up to 100 files.",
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
