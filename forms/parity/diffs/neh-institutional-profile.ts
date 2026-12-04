import type { FormDiff, Recorded } from "../harness/model.ts";
import { REQUIRED_NOTE_HELP } from "./common.ts";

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
      "1-05": {
        ...REQUIRED_NOTE_HELP,
        plan: "Select one option for your organization's operating budget.",
        source:
          "Select one option for your organization's operating budget. One selection is required.",
      },
      "1-06": {
        ...REQUIRED_NOTE_HELP,
        plan: "Select one option for your organization's number of full time staff members.",
        source:
          "Select one option for your organization's number of full time staff members. One selection is required.",
      },
      "1-07": {
        ...REQUIRED_NOTE_HELP,
        plan: "Select one option for your organization's number of part time staff members.",
        source:
          "Select one option for your organization's number of part time staff members. One selection is required.",
      },
      "1-08": {
        ...REQUIRED_NOTE_HELP,
        plan: "Select one option for your organization's number of volunteers.",
        source:
          "Select one option for your organization's number of volunteers. One selection is required.",
      },
      "1-09": {
        ...REQUIRED_NOTE_HELP,
        plan: "Select one option for the number of days your organization is open each year.",
        source:
          "Select one option for the number of days your organization is open each year. One selection is required.",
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
