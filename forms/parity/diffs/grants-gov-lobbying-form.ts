import type { FormDiff } from "../harness/model.ts";
import { coverSheetFlag, PAPER_COPY_HELP } from "./attestation.ts";
import { PREFILLED_HELP } from "./common.ts";

export const DIFF: FormDiff = {
  slug: "grants-gov-lobbying-form",
  dat: {
    differingLabels: {},
    differingHelp: {
      "5-0": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the applicant's legal name.",
        source:
          "Pre-populated from the SF 424. This is the legal name of the organization that will undertake the assistance activity. This should normally be the name under which the organization has registered with the Business Partner Network.",
      },
      "6-1": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the prefix.",
        source:
          "Pre-populated from the SF 424. This is the prefix (e.g., Mr., Mrs., Rev.) for the name of the Authorized Representative.",
      },
      "6-2": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the first name.",
        source:
          "Pre-populated from the SF 424. This is the first (given) name of the Authorized Representative who is signing this form.",
      },
      "6-3": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the middle name.",
        source:
          "Pre-populated from the SF 424. This is the middle name of the Authorized Representative.",
      },
      "6-4": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the last name.",
        source:
          "Pre-populated from the SF 424. This is the last (family) name of the Authorized Representative signing this form.",
      },
      "6-5": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the suffix.",
        source:
          "Pre-populated from the SF 424. This is the suffix (e.g., Jr, Sr, PhD) for the name of the Authorized Representative.",
      },
      "6-6": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. If the cover sheet doesn't include it, enter the position title.",
        source:
          "Pre-populated from the SF 424. This is the title of the Authorized Representative who is signing this form.",
      },
      "6-7": {
        ...PAPER_COPY_HELP,
        plan: "Completed by Grants.gov upon submission.",
        source:
          "It is the organization's responsibility to assure that only properly authorized individuals sign in this capacity and/or submit the application to Grants.gov. If this application is submitted through Grants.gov leave blank. If a hard copy is submitted, the AOR must sign this block.",
      },
      "6-8": {
        ...PAPER_COPY_HELP,
        plan: "Completed by Grants.gov upon submission.",
        source:
          "If this application is submitted through Grants.gov, the system will generate this date. If submitting a hard copy, enter the date the AOR signed the application.",
      },
    },
  },
  ...coverSheetFlag,
};
