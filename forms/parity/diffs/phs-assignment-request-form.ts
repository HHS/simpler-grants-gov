import type { FormDiff } from "../harness/model.ts";
import { nonemptyText } from "./agency-supplements.ts";

const numbered = (name: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${name}${i + 1}`);

export const DIFF: FormDiff = {
  slug: "phs-assignment-request-form",
  xml: "xml-mapping",
  dat: {
    differingLabels: {
      "A-4-1": {
        plan: "Explain why you think the suggestions are appropriate. If you contacted NIH staff, list their name(s).",
        source:
          "Explain why you think the suggestions are appropriate. If you contacted NIH staff, list their name(s). Entry is limited to 1000 characters.",
        category: "intentional",
        reason:
          "The form leaves the length limit out of the label: the field states its own limit, and the help text repeats it.",
      },
      "A-6-1": {
        plan: "Individuals who should not review your application and why",
        source: "Entry is limited to 1000 characters",
        category: "intentional",
        reason:
          "The DAT labels the box with its length limit and puts the question in the heading above it. The form labels the field with the question, so it makes sense on its own in the error list.",
      },
    },
  },
  xsd: {
    differingRules: nonemptyText([
      ...numbered("SuggestedAwardingComponent", 3),
      ...numbered("SuggestedStudySection", 3),
      "RationaleSuggestions",
      ...numbered("Expertise", 5),
      "NotReview",
    ]),
  },
};
