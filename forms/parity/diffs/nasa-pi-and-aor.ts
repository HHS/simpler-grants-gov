import type { FormDiff, Pinned } from "../harness/model.ts";
import { conditionalStar, PREFILLED_HELP, SHARED_HELP } from "./common.ts";

const USERNAME_MIN_LENGTH: Pinned = {
  plan: null,
  source: 0,
  category: "intentional",
  reason:
    "The XSD sets UserName's minLength to 0, which allows any string. The form states no minimum.",
};

export const DIFF: FormDiff = {
  slug: "nasa-pi-and-aor",
  dat: {
    absentFromPlan: {},
    differingLabels: {
      "3-7": conditionalStar("If yes, Select U.S. Government agency"),
    },
    differingHelp: {
      "2-1": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The authorized representative's prefix.",
        source: "Pre-populated from the SF 424 (R&R).",
      },
      "2-2": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The authorized representative's first name.",
        source: "Pre-populated from the SF 424 (R&R).",
      },
      "2-3": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The authorized representative's middle name.",
        source: "Pre-populated from the SF 424 (R&R).",
      },
      "2-4": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The authorized representative's last name.",
        source: "Pre-populated from the SF 424 (R&R).",
      },
      "2-5": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The authorized representative's suffix.",
        source: "Pre-populated from the SF 424 (R&R).",
      },
      "3-1": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The PD/PI's prefix.",
        source: "Pre-populated from the SF 424 (R&R).",
      },
      "3-2": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The PD/PI's first name.",
        source: "Pre-populated from the SF 424 (R&R).",
      },
      "3-3": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The PD/PI's middle name.",
        source: "Pre-populated from the SF 424 (R&R).",
      },
      "3-4": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The PD/PI's last name.",
        source: "Pre-populated from the SF 424 (R&R).",
      },
      "3-5": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The PD/PI's suffix.",
        source: "Pre-populated from the SF 424 (R&R).",
      },
      "2-6": {
        plan: "If registered with NSPIRES, enter your username.",
        source: "If registered with NSPIRES enter your username",
        category: "intentional",
        reason: "The form adds punctuation to the DAT's help.",
      },
      "3-6": {
        ...SHARED_HELP,
        plan: "Select Yes or No.",
        source: "A selection is required.",
      },
      "3-9": {
        ...SHARED_HELP,
        plan: "Select Yes or No.",
        source: "A selection is required.",
      },
    },
    differingRules: {},
  },
  xsd: {
    differingRules: {
      "AuthorizedRepresentativeName/UserName/minLength": USERNAME_MIN_LENGTH,
    },
  },
};
