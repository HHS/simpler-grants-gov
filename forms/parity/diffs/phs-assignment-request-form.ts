import type { FormDiff, Pinned } from "../harness/model.ts";

const sectionHelp = (source: string): Pinned => ({
  plan: null,
  source,
  category: "intentional",
  reason: "Applicants see this instruction once at the top of the section.",
});

const awardingHelp = sectionHelp(
  "Enter suggestion for awarding component (e.g., NCI). All requests will be considered; however, assignment requests cannot always be honored.",
);
const studySectionHelp = sectionHelp(
  "Enter suggested study section (e.g., AIRT). All suggestions will be considered; however, study section requests cannot always be honored. Entry limited to 20 characters.",
);
const expertiseHelp = sectionHelp(
  "Enter scientific area of expertise needed to review your application.",
);
const narrativeHelp = sectionHelp("Entry is limited to 1000 characters.");

export const DIFF: FormDiff = {
  slug: "phs-assignment-request-form",
  xml: "xml-mapping",
  dat: {
    differingLabels: {
      "A-4-1": {
        plan: "Rationale for assignment suggestions",
        source:
          "Explain why you think the suggestions are appropriate. If you contacted NIH staff, list their name(s). Entry is limited to 1000 characters.",
        category: "intentional",
        reason:
          "The field has a short label. The section explains what to include.",
      },
      "A-6-1": {
        plan: "Individuals who should not review and why",
        source: "Entry is limited to 1000 characters",
        category: "intentional",
        reason:
          "The field names the requested information. The section gives the character limit.",
      },
    },
    differingHelp: {
      "A-2-2": awardingHelp,
      "A-2-3": awardingHelp,
      "A-2-4": awardingHelp,
      "A-3-2": studySectionHelp,
      "A-3-3": studySectionHelp,
      "A-3-4": studySectionHelp,
      "A-4-1": narrativeHelp,
      "A-5-2": expertiseHelp,
      "A-5-3": expertiseHelp,
      "A-5-4": expertiseHelp,
      "A-5-5": expertiseHelp,
      "A-5-6": expertiseHelp,
      "A-6-1": narrativeHelp,
    },
  },
  xsd: {
    differingRules: Object.fromEntries(
      [1, 2, 3].map((slot) => [
        `SuggestedStudySection${slot}/pattern`,
        {
          plan: "^[^\\s()\\-]*$",
          source: null,
          category: "intentional",
          reason:
            "The DAT and NIH instructions say to remove spaces, hyphens and parentheses from the code. The form asks the applicant to correct those characters. The XSD checks length.",
        } satisfies Pinned,
      ]),
    ),
  },
};
