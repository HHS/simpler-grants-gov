import type { FormDiff } from "../harness/model.ts";
import { nonemptyText } from "./agency-supplements.ts";
import { REQUIRED_NOTE_HELP } from "./common.ts";

export const DIFF: FormDiff = {
  slug: "afri-project-type",
  xml: "xml-mapping",
  dat: {
    differingHelp: {
      "05": {
        ...REQUIRED_NOTE_HELP,
        plan: null,
        source: "One selection is required.",
      },
      "10": {
        ...REQUIRED_NOTE_HELP,
        plan: null,
        source: "One selection is required.",
      },
    },
  },
  xsd: {
    differingRules: nonemptyText(["GrantType_Group/OtherDescription"]),
  },
};
