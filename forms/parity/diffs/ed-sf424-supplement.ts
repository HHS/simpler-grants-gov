import type { FormDiff, Recorded } from "../harness/model.ts";
import {
  emailMinLength,
  REQUIRED_NOTE_HELP,
  SHARED_HELP,
  standardLabel,
} from "./common.ts";

const GRANTEE_LABEL =
  "a. Are you a new potential grantee as defined in the program competition’s NIA?";
const NOT_APPLICABLE =
  "N/A. This item is not applicable because the program competition’s notice inviting applications (NIA) does not include a definition “New Potential Grantee.” This item is not applicable when the program competition’s NIA does not include the definition.";
const YES_NO = ["Y: Yes", "N: No"];

/** Item 3's N/A checkbox, asked as a third option on 3a. */
const ONE_ANSWER: Recorded = {
  category: "intentional",
  reason:
    "The DAT asks N/A as a separate checkbox and requires 3a unless it's checked. The form adds N/A as a third option on 3a instead, so 3a always needs an answer. The XML mapping writes NotApplicable when N/A is selected, and IsNewGrantee for Yes or No.",
};

/** Integer fields with their range in the DAT's character columns. */
const INTEGER_RANGE: Recorded = {
  category: "gap",
  reason:
    "The DAT puts this integer's 0–100 range in its min and max character columns, so the harness treats it as a length limit. The form validates the range, which matches both the DAT and the XSD.",
};

/** Yes/No radio groups with help on each option. */
const OPTION_HELP: Recorded = {
  category: "intentional",
  reason:
    "The DAT attaches help to each Yes and No option instead of the question. The form combines the option help, in order, into the question's help.",
};

/** Province, which the DAT doesn't ask for. */
const NOT_ASKED: Recorded = {
  category: "intentional",
  reason:
    "The XSD's address type allows a province, but the DAT doesn't ask for one, so we leave it off the form.",
};

/** A sentence choice that the XML mapping converts to Y or N. */
const LABEL_FOR_YES_NO: Recorded = {
  category: "intentional",
  reason:
    "The DAT uses full sentences as the radio options. The form saves the selected sentence, and the XML mapping converts it to Y: Yes or N: No.",
};

/** Item 2's assurance, a checkbox the applicant must check. */
const MUST_ASSURE: Recorded = {
  category: "upstream",
  reason:
    "The XSD allows Y: Yes or N: No, but the DAT requires applicants to check the section 427 assurance, so the only value it ever sends is Y: Yes. The plan only accepts Y: Yes.",
};

/** Item 5's optional BABAA question. */
const OPTIONAL_BABAA: Recorded = {
  category: "intentional",
  reason:
    "The DAT's help says one selection is required, but its Required? column says No and the XSD makes SubjecttoBABAA optional. The form keeps the question optional and drops the note.",
};

/** Help for 3a, combined from its Yes and No options. */
const GRANTEE_HELP: Recorded = {
  category: "intentional",
  reason:
    "The DAT attaches 3a's help to the Yes and No options and adds that one selection is required unless N/A is checked. The form combines the option help into the question's help, and since N/A is a third option, the form just requires an answer.",
};

export const DIFF: FormDiff = {
  slug: "ed-sf424-supplement",
  xml: "xml-mapping",
  dat: {
    absentFromPlan: { "3-1": ONE_ANSWER },
    differingLabels: {
      "1-08": standardLabel("Street 1", "Street1"),
      "1-09": standardLabel("Street 2", "Street2"),
      "1-11": standardLabel("County/Parish", "County"),
      "1-12": standardLabel("State", "* State"),
      "1-13": standardLabel("Zip / Postal Code", "* Zip Code"),
      "3-3": {
        plan: `* ${GRANTEE_LABEL}`,
        source: GRANTEE_LABEL,
        ...ONE_ANSWER,
      },
    },
    differingRules: {
      "1-06/maxLength": { plan: null, source: 100, ...INTEGER_RANGE },
      "3-3/required": { plan: "yes", source: "no", ...ONE_ANSWER },
    },
    differingHelp: {
      "1-01": {
        plan: "Enter the prefix.",
        source:
          "Enter the prefix (e.g., Mr., Mrs., Rev) for the Project Director.",
        ...SHARED_HELP,
      },
      "1-02": {
        plan: "Enter the first name.",
        source:
          "Enter first (given) name of the designated Project Director for the project. This field is required.",
        ...SHARED_HELP,
      },
      "1-03": {
        plan: "Enter the middle name.",
        source:
          "Enter middle (family) name of the designated Project Director for the project.",
        ...SHARED_HELP,
      },
      "1-04": {
        plan: "Enter the last name.",
        source:
          "Enter last (family) name of the designated Project Director for the project. This field is required.",
        ...SHARED_HELP,
      },
      "1-05": {
        plan: "Enter the suffix.",
        source:
          "Enter the suffix (e.g., Jr., Sr., PhD), if appropriate, for the Project Director.",
        ...SHARED_HELP,
      },
      "1-06": {
        plan: "Enter Project Director Level of Effort (percentage of time devoted to grant).",
        source:
          "Enter Project Director Level of Effort (percentage of time devoted to grant). This field is required.",
        ...REQUIRED_NOTE_HELP,
      },
      "1-08": {
        plan: "Enter the first line of the street address.",
        source:
          "Enter street address for the Project Director's office. This field is required.",
        ...SHARED_HELP,
      },
      "1-09": {
        plan: "Enter the second line of the street address.",
        source:
          "Enter second line of the street address for the Project Director's office.",
        ...SHARED_HELP,
      },
      "1-10": {
        plan: "Enter the city.",
        source:
          "Enter city for the Project Director's office. This field is required.",
        ...SHARED_HELP,
      },
      "1-11": {
        plan: "Enter the county or parish.",
        source: "Enter the County for the Project Director's office.",
        ...SHARED_HELP,
      },
      "1-12": {
        plan: "Select the state. This field is required if the country is the United States.",
        source:
          "Select the state in which the Project Director's office is found.",
        ...SHARED_HELP,
      },
      "1-13": {
        plan: "Enter the zip / postal code. A US ZIP code needs all nine digits (ZIP+4), and is required.",
        source:
          "Enter the ZIP / Postal Code for the Project Director's office.",
        ...SHARED_HELP,
      },
      "1-14": {
        plan: "Select the country.",
        source:
          "Select the country for the Project Director. This field is required.",
        ...SHARED_HELP,
      },
      "1-15": {
        plan: "Project Director phone number, including area code.",
        source:
          "Project Director phone number, including area code. This field is required.",
        ...REQUIRED_NOTE_HELP,
      },
      "1-17": {
        plan: "Project Director email address.",
        source: "Project Director email address. This field is required.",
        ...REQUIRED_NOTE_HELP,
      },
      "2-1": {
        plan: "I assure that the proposed project complies with the requirements in section 427 of the General Education Provisions Act (20 U.S.C. 1228a). Check to select.",
        source:
          "I assure that the proposed project complies with the requirements in section 427 of the General Education Provisions Act (20 U.S.C. 1228a). This field is required. Check to select.",
        ...REQUIRED_NOTE_HELP,
      },
      "2-2": {
        plan: "Please list the page numbers of the application where the compliance can be found.",
        source:
          "Please list the page numbers of the application where the compliance can be found. This field is required.",
        ...REQUIRED_NOTE_HELP,
      },
      "5-02": {
        plan: null,
        source: "One selection is required.",
        ...OPTIONAL_BABAA,
      },
      "3-3": {
        plan: 'Check "Yes" if you meet the definition for new potential grantees specified in the program competition’s NIA and included on the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424." By checking "Yes" the applicant certifies that it meets the new potential grantee requirements. Check "No" if you do not meet the definition for new potential grantees specified in the program competition’s NIA and included on the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424."',
        source: "One selection is required if N/A is not checked.",
        ...GRANTEE_HELP,
      },
      "4-1": {
        plan: 'Check "Yes" if research activities involving human subjects are planned at any time during the proposed project period, either at the applicant organization or at any other performance site or collaborating institution. Check "Yes" even if the research is exempt from the regulations for the protection of human subjects. (See I.B. "Exemptions" in attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance Form.") Check "No" if research activities involving human subjects are not planned at any time during the proposed project period. The remaining parts of this item are then not applicable.',
        source: null,
        ...OPTION_HELP,
      },
      "4-4": {
        plan: 'Check "Yes" if all the research activities proposed are designated to be exempt from the regulations. Check the exemption number(s) corresponding to one or more of the eight exemption categories (Regulation revised in 2018 and became effective in 2019) listed in I.B. "Exemptions." In addition, follow the instructions in II.A. "Exempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below. Check "No" if some or all of the planned research activities are covered (not exempt). In addition, follow the instructions in II.B. "Nonexempt Research Narrative" in the attached page entitled "Definitions for U.S. Department of Education Supplemental Information for the SF-424 Application for Federal Assistance." Attach this narrative below.',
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
      "IsNewGrantee/required": {
        plan: "yes",
        source: "no",
        ...ONE_ANSWER,
      },
      "IsNewGrantee/enumType": {
        plan: null,
        source: "YesNoDataType",
        ...ONE_ANSWER,
      },
      "Compliance/enumType": {
        plan: null,
        source: "YesNoDataType",
        ...MUST_ASSURE,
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
      "new_potential_grantee.answer/enum": {
        plan: ["Y: Yes", "N: No", `no code for ${NOT_APPLICABLE}`],
        source: YES_NO,
        ...ONE_ANSWER,
      },
    },
  },
};
