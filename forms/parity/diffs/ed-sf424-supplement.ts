import type { FormDiff, Recorded } from "../harness/model.ts";
import { BANK_WORDING, emailMinLength } from "./common.ts";

const NOVICE_LABEL =
  "a. Are you either a new potential grantee or novice applicant as defined in the program competition's NIA?";
const NOT_APPLICABLE =
  "N/A. This item is not applicable because the program competition’s notice inviting applications (NIA) does not include a definition of either “New Potential Grantee” or “Novice Applicant.”";
const BABAA = [
  "This application does not include any infrastructure projects or activities and therefore IS NOT subject the BABAA domestic sourcing requirements.",
  "This application IS subject to the BABAA domestic sourcing requirements, because the proposed grant project described in this application includes the following infrastructure projects or activities:",
];
const YES_NO = ["Y: Yes", "N: No"];

/** Item 2's N/A checkbox, which the form asks as a third answer to 2a. */
const ONE_ANSWER: Recorded = {
  category: "intentional",
  reason:
    "The DAT asks an N/A checkbox and requires 2a unless it's checked. The form asks N/A as a third answer to 2a, so 2a is required unless N/A is chosen, and the XML mapping writes NotApplicable for N/A and IsNoviceApplicant for Yes or No.",
};

/** Integer fields, whose range the DAT gives in its character columns. */
const INTEGER_RANGE: Recorded = {
  category: "intentional",
  reason:
    "The DAT gives the integer's range in its minimum and maximum character columns. The form checks the value's range, as the XSD does, not its length.",
};

/** The DAT's Yes/No radio groups, whose help is on each option. */
const OPTION_HELP: Recorded = {
  category: "intentional",
  reason:
    "The DAT puts the help on each Yes and No option, not on the question. The form shows one help for the question, which joins the options' help.",
};

/** Province, which the DAT doesn't ask. */
const NOT_ASKED: Recorded = {
  category: "intentional",
  reason:
    "AddressDataTypeV3 permits Province, but the DAT doesn't ask for it, so the form doesn't either.",
};

/** A choice the form stores as its label, and the XML mapping writes as Y or N. */
const LABEL_FOR_YES_NO: Recorded = {
  category: "intentional",
  reason:
    "The DAT asks a radio group whose options are sentences. The form stores the chosen sentence, and the XML mapping writes the YesNoDataType value with $match.",
};

export const DIFF: FormDiff = {
  slug: "ed-sf424-supplement",
  xml: "xml-mapping",
  wording: BANK_WORDING,
  dat: {
    absentFromPlan: { "2-1": ONE_ANSWER },
    differingLabels: {
      "2-3": { plan: `* ${NOVICE_LABEL}`, source: NOVICE_LABEL, ...ONE_ANSWER },
    },
    differingRules: {
      "1-06/maxLength": { plan: null, source: 100, ...INTEGER_RANGE },
      "2-3/required": { plan: "yes", source: "no", ...ONE_ANSWER },
      "2-4/maxLength": { plan: null, source: 99, ...INTEGER_RANGE },
    },
    differingHelp: {
      "2-3": {
        plan: 'Check "Yes" if you meet the definition for new potential grantees or novice applicants specified in the program competition’s NIA. Check "No" if you do not. Check "N/A" if the program competition’s NIA does not include either definition. One selection is required.',
        source: "One selection is required if N/A is not checked.",
        ...ONE_ANSWER,
      },
      "3-1": {
        plan: 'Check "Yes" if research activities involving human subjects are planned at any time during the proposed project period, either at the applicant organization or at any other performance site or collaborating institution. Check "Yes" even if the research is exempt from the regulations for the protection of human subjects.',
        source: null,
        ...OPTION_HELP,
      },
      "3-4": {
        plan: 'Check "Yes" if all the research activities proposed are designated to be exempt from the regulations, and check the exemption numbers that apply. Check "No" if some or all of the planned research activities are covered (not exempt).',
        source: null,
        ...OPTION_HELP,
      },
    },
  },
  xsd: {
    absentFromPlan: { "ProjectDirector/Address/Province": NOT_ASKED },
    differingRules: {
      ...emailMinLength([
        "ProjectDirector/Email",
        "ProjectDirector/AlternateEmail",
      ]),
      "IsNoviceApplicant/required": {
        plan: "yes",
        source: "no",
        ...ONE_ANSWER,
      },
      "IsNoviceApplicant/enumType": {
        plan: null,
        source: "YesNoDataType",
        ...ONE_ANSWER,
      },
      "SubjecttoBABAA/enumType": {
        plan: null,
        source: "YesNoDataType",
        ...LABEL_FOR_YES_NO,
      },
    },
  },
  jsonSchema: {
    absentFromPlan: { "contacts.project_director.address.province": NOT_ASKED },
  },
  xmlMapping: {
    absentFromPlan: {
      "contacts.project_director.address.province -> ProjectDirector/Address/Province":
        NOT_ASKED,
    },
  },
  jsonSchemaVsXsd: {
    differingRules: {
      ...emailMinLength([
        "contacts.project_director.email",
        "contacts.project_director.alternate_email",
      ]),
      "novice_applicant.answer/enum": {
        plan: ["Yes", "No", NOT_APPLICABLE],
        source: YES_NO,
        ...ONE_ANSWER,
      },
      "babaa.applicability/enum": {
        plan: BABAA,
        source: YES_NO,
        ...LABEL_FOR_YES_NO,
      },
    },
  },
};
