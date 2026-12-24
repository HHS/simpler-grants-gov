import type { FormDiff, Pinned } from "../harness/model.ts";
import { coverSheetFlag } from "./attestation.ts";
import { PREFILLED_HELP, REQUIRED_NOTE_HELP, SHARED_HELP } from "./common.ts";

const REQUIRED = " This field is required.";

const submitted: Pinned = {
  ...SHARED_HELP,
  plan: "Completed by Grants.gov upon submission.",
  source: "Completed by Grants.gov upon submission." + REQUIRED,
};

export const DIFF: FormDiff = {
  slug: "usda-ad-1047",
  dat: {
    differingHelp: {
      "3-1": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the applicant's legal name.",
        source:
          "Pre-populated from the Application cover sheet. This field is required.",
      },
      "3-2": {
        ...REQUIRED_NOTE_HELP,
        plan: "Enter the PR/Award Number or Project Name.",
        source:
          "Enter the PR/Award Number or Project Name. This field is required.",
      },
      "4-2": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the prefix.",
        source: "Pre-populated from the Application cover sheet.",
      },
      "4-3": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the first name.",
        source:
          "Pre-populated from the Application cover sheet. This field is required.",
      },
      "4-4": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the middle name.",
        source: "Pre-populated from the Application cover sheet.",
      },
      "4-5": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the last name.",
        source:
          "Pre-populated from the Application cover sheet. This field is required.",
      },
      "4-6": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the suffix.",
        source: "Pre-populated from the Application cover sheet.",
      },
      "4-7": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the position title.",
        source:
          "Pre-populated from the Application cover sheet. This field is required.",
      },
      "5-1": submitted,
      "5-2": submitted,
    },
  },
  ...coverSheetFlag,
};
