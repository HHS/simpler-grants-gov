import type { FormDiff } from "../harness/model.ts";
import { coverSheetFlag } from "./attestation.ts";
import { PREFILLED_HELP, REQUIRED_NOTE_HELP, SHARED_HELP } from "./common.ts";

export const DIFF: FormDiff = {
  slug: "usda-ad-3030",
  dat: {
    differingHelp: {
      "1-05": {
        ...REQUIRED_NOTE_HELP,
        plan: "Enter the Applicant's Name.",
        source: "Enter the Applicant's Name. This field is required.",
      },
      "1-06": {
        ...REQUIRED_NOTE_HELP,
        plan: "Enter the Applicant's Address including Zip Code.",
        source:
          "Enter the Applicant's Address including Zip Code. This field is required.",
      },
      "1-07": {
        ...REQUIRED_NOTE_HELP,
        plan: "Enter the last four digits of the Tax ID Number.",
        source:
          "Enter the last four digits of the Tax ID Number. This field is required.",
      },
      "1-08": {
        ...REQUIRED_NOTE_HELP,
        plan: "Select Yes or No.",
        source: "One selection is required.",
      },
      "1-09": {
        ...REQUIRED_NOTE_HELP,
        plan: "Select Yes or No.",
        source: "One selection is required.",
      },
      "1-13": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the position title.",
        source:
          "Pre-populated from the Application cover sheet. This is a required field.",
      },
      "1-12": {
        ...SHARED_HELP,
        plan: "Completed by Grants.gov upon submission.",
        source:
          "Completed by Grants.gov upon submission. This is a required field.",
      },
      "1-14": {
        ...SHARED_HELP,
        plan: "Completed by Grants.gov upon submission.",
        source:
          "Completed by Grants.gov upon submission. This is a required field.",
      },
    },
  },
  xsd: {
    differingRules: {
      "TaxIDNumber/pattern": {
        plan: "^[0-9]{4}$",
        source: null,
        category: "upstream",
        reason:
          "The DAT says the Tax ID must be 4 digits. The XSD only limits its length to 4, so the form adds the DAT's rule.",
      },
    },
  },
  ...coverSheetFlag,
};
