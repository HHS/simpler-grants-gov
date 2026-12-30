import type { FormDiff, Recorded } from "../harness/model.ts";
import { REQUIRED_NOTE_HELP, TRAILING_PERIOD } from "./common.ts";

/** Question 6's two checkboxes, asked as one question. */
const ONE_CHOICE: Recorded = {
  category: "intentional",
  reason:
    "The DAT asks two checkboxes and automatically checks the second when the first is checked. The form asks one question whose options cover both, so the answers can't conflict. The XML mapping writes NewToAgency and NewToProgram from that one answer.",
};

/** Staff count choices in title case. */
const TITLE_CASE_CHOICES: Recorded = {
  category: "intentional",
  reason:
    "The form shows the staff counts in title case to match other SGG choices. The XML mapping converts them back to the XSD's lowercase codes.",
};

export const DIFF: FormDiff = {
  slug: "neh-institutional-profile",
  xml: "xml-mapping",
  dat: {
    absentFromPlan: { "1-12": ONE_CHOICE },
    differingLabels: {
      "1-05": {
        plan: "1. Operating Budget: Indicate the size of the operating budget in the most recently completed fiscal year",
        source:
          "1. Operating Budget: Indicate the size of the operating budget in the most recently completed fiscal year.",
        ...TRAILING_PERIOD,
      },
      "1-06": {
        plan: "2. Full-Time Staff: Indicate the number of full-time paid staff members",
        source:
          "2. Full-Time Staff: Indicate the number of full-time paid staff members.",
        ...TRAILING_PERIOD,
      },
      "1-07": {
        plan: "3. Part-Time Staff: Indicate the number of part-time paid staff members",
        source:
          "3. Part-Time Staff: Indicate the number of part-time paid staff members.",
        ...TRAILING_PERIOD,
      },
      "1-08": {
        plan: "4. Volunteers: Indicate the number of volunteers",
        source: "4. Volunteers: Indicate the number of volunteers.",
        ...TRAILING_PERIOD,
      },
      "1-11": {
        plan: "6. Previous Applications: Indicate whether you have applied for NEH grants in the past",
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
      "FullTimeStaff/enumType": {
        plan: null,
        source: "NEHInstitutionalProfile_Staff_DataType",
        ...TITLE_CASE_CHOICES,
      },
      "PartTimeStaff/enumType": {
        plan: null,
        source: "NEHInstitutionalProfile_Staff_DataType",
        ...TITLE_CASE_CHOICES,
      },
      "Volunteers/enumType": {
        plan: null,
        source: "NEHInstitutionalProfile_Staff_DataType",
        ...TITLE_CASE_CHOICES,
      },
      "NewToAgency/enumType": {
        plan: null,
        source: "YesNoDataType",
        ...ONE_CHOICE,
      },
    },
  },
};
