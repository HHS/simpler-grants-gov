import type { FormDiff, Recorded } from "../harness/model.ts";

const OPTIONS = [
  "This application is the first submitted by the organization to NEH.",
  "This application is the first submitted by the organization to this NEH program.",
  "The organization has applied to this NEH program before.",
];

/** Question 6's two checkboxes, which the form asks as one choice. */
const ONE_CHOICE: Recorded = {
  category: "intentional",
  reason:
    "The DAT asks two checkboxes and checks the second whenever the first is checked. The form asks one choice that states both, so the rule always holds, and the XML mapping writes NewToAgency and NewToProgram from it.",
};

export const DIFF: FormDiff = {
  slug: "neh-institutional-profile",
  xml: "xml-mapping",
  dat: {
    absentFromPlan: { "1-12": ONE_CHOICE },
    differingLabels: {
      "1-11": {
        plan: "6. Previous Applications: Indicate whether you have applied for NEH grants in the past.",
        source:
          "This application is the first submitted by the organization to NEH.",
        ...ONE_CHOICE,
      },
    },
    differingHelp: {
      "1-11": {
        plan: "Indicate whether this application is the organization's first to NEH, or to this NEH program.",
        source:
          "Indicate that this application is the first submitted by the organization to NEH. If you select this option, it will automatically indicate that this application is your organization's first to this NEH program.",
        ...ONE_CHOICE,
      },
    },
  },
  xsd: {
    differingRules: {
      "NewToAgency/enumType": {
        plan: null,
        source: "YesNoDataType",
        ...ONE_CHOICE,
      },
    },
  },
  jsonSchemaVsXsd: {
    differingRules: {
      "previous_applications/enum": {
        plan: OPTIONS,
        source: ["Y: Yes", "N: No"],
        ...ONE_CHOICE,
      },
    },
  },
};
