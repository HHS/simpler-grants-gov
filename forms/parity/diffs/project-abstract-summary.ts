import type { FormDiff } from "../harness/model.ts";
import { PREFILLED_HELP, REQUIRED_NOTE_HELP } from "./common.ts";

export const DIFF: FormDiff = {
  slug: "project-abstract-summary",
  xml: "xml-mapping",
  dat: {
    differingHelp: {
      "03-0": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The legal name of the applicant organization.",
        source:
          "This is the legal name of applicant which will undertake the assistance activity. This field is required.",
      },
      "04-0": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The title of the project.",
        source:
          "This is the project title or brief description of the project. This field is required.",
      },
      "05-0": {
        ...REQUIRED_NOTE_HELP,
        plan: "Enter a work summary or abstract of the work to be performed under this project.",
        source:
          "Enter a work summary or abstract of the work to be performed under this project. This field is required.",
      },
      "01-0": {
        plan: "Pre-populated from the funding opportunity. The funding opportunity number.",
        source:
          "Funding Opportunity Number for the particular program announcement. Pre-populated from the Application cover sheet. This field is required.",
        category: "intentional",
        reason:
          "The form fills this from the funding opportunity. Its help names that source, like the help on answers that the form copies from the cover sheet.",
      },
      "02-0": {
        plan: "Pre-populated from the funding opportunity. The program's assistance listing number, if the opportunity has one.",
        source:
          "Assistance Listing Number assigned to the Program. Pre-populated from the Application cover sheet.",
        category: "intentional",
        reason:
          "The form fills this from the funding opportunity. Its help names that source, like the help on answers that the form copies from the cover sheet.",
      },
    },
  },
};
