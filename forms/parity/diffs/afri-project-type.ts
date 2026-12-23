import type { FormDiff } from "../harness/model.ts";
import { nonemptyText } from "./agency-supplements.ts";

export const DIFF: FormDiff = {
  slug: "afri-project-type",
  xml: "xml-mapping",
  xsd: {
    differingRules: nonemptyText(["GrantType_Group/OtherDescription"]),
  },
};
