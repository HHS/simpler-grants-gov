import type { FormDiff } from "../harness/model.ts";
import { coverSheetFlag, PREFILLED } from "./attestation.ts";
import { SHARED_HELP } from "./common.ts";

export const DIFF: FormDiff = {
  slug: "usda-ad-3030",
  dat: {
    differingHelp: {
      "1-12": {
        ...SHARED_HELP,
        plan: "Completed by Grants.gov upon submission.",
        source:
          "Completed by Grants.gov upon submission. This is a required field.",
      },
      "1-13": {
        ...PREFILLED,
        plan: "Enter the position title.",
        source:
          "Pre-populated from the Application cover sheet. This is a required field.",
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
