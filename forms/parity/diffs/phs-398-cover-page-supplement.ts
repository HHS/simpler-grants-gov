import type { FormDiff, Pinned, Recorded } from "../harness/model.ts";

const radioChoice: Recorded = {
  category: "intentional",
  reason:
    "The DAT lists radio choices separately. The form stores one answer for the parent question.",
};

const formerName: Pinned = {
  plan: "conditional",
  source: "yes",
  category: "intentional",
  reason:
    "The DAT requires the first and last names only when the project director or principal investigator changes.",
};

const requiredText: Pinned = {
  plan: 1,
  source: 0,
  category: "intentional",
  reason:
    "The DAT requires an answer when this condition applies. An empty string leaves it unanswered.",
};

const registryMinimum: Pinned = {
  plan: null,
  source: 0,
  category: "intentional",
  reason: "The DAT asks for four digits. The pattern excludes an empty string.",
};

const sourceOnly: Record<string, Recorded> = {
  application_type: {
    category: "intentional",
    reason:
      "The R&R cover supplies the application type to determine which follow-up questions apply. It is submitted on the cover only.",
  },
  vertebrate_animals_used: {
    category: "intentional",
    reason:
      "R&R Other Project Information supplies the animal-use answer to determine when the supplement asks about euthanasia. The supplement has no separate XML field for that answer.",
  },
};

export const DIFF: FormDiff = {
  xmlMappingVsJsonSchema: { absentFromPlan: sourceOnly },
  slug: "phs-398-cover-page-supplement",
  xml: "xml-mapping",
  dat: {
    absentFromPlan: {
      "A-1-1a": radioChoice,
      "A-1-1b": radioChoice,
      "A-2-1a": radioChoice,
      "A-2-1b": radioChoice,
      "F-1-2": {
        category: "intentional",
        reason:
          "The former investigator name is a group. Its five answer fields are listed separately.",
      },
    },
    differingLabels: {
      "E-1-1": {
        plan: "Inventions and Patents",
        source: "* Inventions and Patents",
        category: "intentional",
        reason: "Only renewal applications require this question.",
      },
      "E-2-1": {
        plan: "Previously Reported",
        source: "* Previously Reported",
        category: "intentional",
        reason:
          "Only applicants reporting inventions or patents must answer this question.",
      },
      "F-2-2": {
        plan: "Name of former organization",
        source: "* Name of former organization",
        category: "intentional",
        reason:
          "Only applicants who changed organizations must provide the previous name.",
      },

      "B-2-2": {
        plan: "Budget Period",
        source: "* Budget Period",
        category: "intentional",
        reason:
          "The renderer adds the required marker to the field in each income row.",
      },
      "B-2-3": {
        plan: "Anticipated Amount ($)",
        source: "* Anticipated Amount ($)",
        category: "intentional",
        reason:
          "The renderer adds the required marker to the field in each income row.",
      },
      "B-2-4": {
        plan: "Source(s)",
        source: "* Source(s)",
        category: "intentional",
        reason:
          "The renderer adds the required marker to the field in each income row.",
      },
    },
    differingHelp: {
      "B-1-1": {
        plan: "Select Yes or No.",
        source: null,
        category: "intentional",
        reason:
          "The shared Yes/No question adds a short instruction. The DAT leaves help blank.",
      },
      "A-1-1": {
        plan: "Answer this question if you indicated animal use on R&R Other Project Information.",
        source: null,
        category: "intentional",
        reason:
          "The form explains when to answer using the animal-use response from R&R Other Project Information.",
      },
      "A-2-1": {
        plan: "Answer this if you selected Yes to animal euthanasia.",
        source: null,
        category: "intentional",
        reason: "The form explains the condition next to the AVMA question.",
      },
      "A-3-1": {
        plan: "If your method does not follow the AVMA guidelines, describe the method and explain why you will use it.",
        source:
          'If you answered "No" to the question "Is method consistent with AVMA Guidelines?" you must describe the method of euthanasia and provide a scientific justification for its use. If you answered "Yes", leave the section blank.',
        category: "intentional",
        reason:
          "Shorter wording retains the request to describe and scientifically justify the method. The control becomes inactive for an affirmative AVMA answer.",
      },
      "C-1-1": {
        plan: "If you select Yes, enter the registry numbers below or indicate that the numbers are not available yet.",
        source: null,
        category: "intentional",
        reason:
          "The form explains the two ways to answer the conditional registry questions.",
      },
      "C-3-3": {
        plan: "Enter each four-digit number from the NIH Human Embryonic Stem Cell Registry, such as 0004. To mark the numbers unavailable, delete all rows, including blank ones.",
        source:
          "Enter the 4-digit registration number (e.g., 1234) for a specific stem cell line from the NIH Human Embryonic Stem Cell Registry.",
        category: "intentional",
        reason:
          "The example shows why leading zeros matter. Applicants must remove every entry before they can check the box.",
      },
      "D-1-1": {
        plan: "If you select Yes, upload the compliance assurance and sample IRB consent form below.",
        source: null,
        category: "intentional",
        reason:
          "The form identifies which uploads follow an affirmative answer.",
      },
      "E-1-1": {
        plan: "For a renewal or resubmission of a renewal, select Yes if any inventions were conceived or reduced to practice during the previous period of support. You must answer for a renewal.",
        source: null,
        category: "intentional",
        reason:
          "The DAT puts the prior support period and renewal requirement on the choices (E-1-1a and E-1-1b). Show them once with the question.",
      },
      "E-2-1": {
        plan: "If you answered Yes, indicate whether you previously reported the invention or patent information to the Public Health Service agency or to the official responsible for patent matters at your organization.",
        source: null,
        category: "intentional",
        reason:
          "Both DAT choices (E-2-1a and E-2-1b) describe a previous report. Name the two recipients once and let applicants answer whether they reported it.",
      },
      "F-1-1": {
        plan: "Select Yes if the project director or principal investigator changed since your previous application or award. Leave this blank for a new application.",
        source:
          'Check this box if the project director/principal investigator listed on this application is different from that indicated on a previous application or award. This checkbox should not be used if you selected "New" for the Type of Application field on the SF424 (R&R) form.',
        category: "intentional",
        reason:
          "The instruction matches the local Yes or No control and retains the instruction for a new application.",
      },
      "F-1-3": {
        plan: "Enter the former project director or principal investigator’s prefix, if applicable.",
        source:
          "If this application reflects a change in project director/principal investigator, select the appropriate prefix from the provided list (Mr., Mrs., Miss, Ms., Dr., Rev., Prof.) for the former project director/principal investigator.",
        category: "intentional",
        reason:
          "The form uses the existing text question for a name prefix. The DAT provides a list of common choices.",
      },
      "F-1-7": {
        plan: "Enter the former project director or principal investigator’s suffix, if applicable.",
        source:
          "If this application reflects a change in project director/principal investigator, select the appropriate suffix from the provided list (Jr., Sr., M.D., Ph.D.) for the former project director/principal investigator.",
        category: "intentional",
        reason:
          "The form uses the existing text question for a name suffix. The DAT provides a list of common choices.",
      },
      "F-2-1": {
        plan: "Select Yes if the recipient organization changed since your previous application or award. Leave this blank for a new application.",
        source:
          'Check this box if the recipient organization listed on this application is different from that indicated on a previous application or award. This checkbox should not be used if you selected "New" for the Type of Application field on the SF424 (R&R) form.',
        category: "intentional",
        reason:
          "The instruction matches the local Yes or No control and retains the instruction for a new application.",
      },
      "F-2-2": {
        plan: "Enter the name of the previous recipient organization.",
        source:
          "If this application reflects a change in recipient organization, insert the name of the former organization here.",
        category: "intentional",
        reason:
          "Shorter wording retains the request for the former organization's name.",
      },
    },
    differingRules: {
      "B-2-2/maxLength": {
        plan: null,
        source: 10,
        category: "intentional",
        reason:
          "The DAT uses this column for the maximum period number. The plan constrains the number, which can be 1 through 10.",
      },
      "F-1-4/required": formerName,
      "F-1-6/required": formerName,
    },
  },
  xsd: {
    differingRules: {
      "VertebrateAnimals/EuthanasiaMethodDescription/minLength": requiredText,
      "IncomeBudgetPeriod/Source/minLength": requiredText,
      "StemCells/CellLines/minLength": registryMinimum,
      "StemCells/CellLines/pattern": {
        plan: "^[0-9]{4}$",
        source: null,
        category: "upstream",
        reason:
          "The DAT requires an NIH registry number of exactly four digits. The XSD only limits the text length.",
      },
    },
  },
  jsonSchemaVsXsd: {
    differingRules: {
      "registry_numbers[]/minLength": registryMinimum,
    },
  },
};
