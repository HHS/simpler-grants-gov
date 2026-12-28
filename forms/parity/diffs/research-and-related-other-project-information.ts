import type { FormDiff, Recorded } from "../harness/model.ts";

const exemption: Recorded = {
  category: "intentional",
  reason:
    "Each checkbox is a choice in the exemption list. Selected codes are written as separate ExemptionNumber elements.",
};
export const DIFF: FormDiff = {
  slug: "research-and-related-other-project-information",
  xml: "xml-mapping",
  dat: {
    differingHelp: {
      "01-0": {
        category: "intentional",
        plan: "If activities involving human subjects are planned at any time during the proposed project at any performance site, check yes. Check yes, even if the proposed project is exempt from Regulations for the Protection of Human Subjects. If no, skip the rest of block 1. This field is required.",
        source: null,
        reason:
          "The radio question shows one set of instructions for both answers.",
      },
      "01-a-1": {
        category: "intentional",
        plan: "Indicate whether the project is exempt from Federal regulations.",
        source: "Is the Project Exempt from Federal regulations is required.",
        reason:
          "The DAT repeats the question as a validation error. The form asks applicants to indicate whether the project is exempt.",
      },
      "01-a-2a": {
        category: "intentional",
        plan: "If IRB review is pending, check Yes. If IRB review is not pending, check No.",
        source: null,
        reason:
          "The radio question shows one set of instructions for both answers.",
      },
      "01-a-3": {
        category: "intentional",
        plan: "Enter the latest IRB approval date. Leave this blank if review is pending.",
        source:
          "Enter the latest Institutional Review Board (IRB) approval date (if available). Leave blank if Pending.",
        reason:
          "The DAT rule requires an approval date when review is complete. The instructions reflect that rule.",
      },
      "02-0": {
        category: "intentional",
        plan: "If activities involving vertebrate animals are planned at any time during the proposed project at any performance site, check yes. If no, skip the rest of block 2. This field is required.",
        source: null,
        reason:
          "The radio question shows one set of instructions for both answers.",
      },
      "02-a-2a": {
        category: "intentional",
        plan: "Indicate if an Institutional Animal Care and Use Committee (IACUC) review is pending.",
        source: null,
        reason:
          "The radio question shows one set of instructions for both answers.",
      },
      "02-a-3": {
        category: "intentional",
        plan: "Enter the latest IACUC approval date. Leave this blank if review is pending.",
        source:
          "Enter the latest Institutional Review Board (IRB) approval date (if available). Leave blank if Pending.",
        reason:
          "The DAT help names the IRB in the animal oversight section. This field records the IACUC approval date.",
      },
      "02-a-4": {
        category: "intentional",
        plan: "Enter the federally approved animal welfare assurance number.",
        source: "Enter the Federally approved assurance number, if available.",
        reason:
          "The DAT requires an assurance number when IACUC review is complete. Its help describes the number as optional.",
      },
      "03-0": {
        category: "intentional",
        plan: 'Patentable ideas, trade secrets, privileged or confidential commercial or financial information, disclosure of which may harm the applicant, should be included in applications only when such information is necessary to convey an understanding of the proposed project. If the application includes such information, check yes and clearly mark each line or paragraph on the pages containing the proprietary/privileged information with a legend similar to: "The following contains proprietary/privileged information that (name of applicant) requests not be released to persons outside the Government, except for purposes of review and evaluation." This field is required.',
        source: null,
        reason:
          "The radio question shows one set of instructions for both answers.",
      },
      "04-a": {
        category: "intentional",
        plan: "Indicate if this project has an actual or potential impact - positive or negative - on the environment. This field is required.",
        source: null,
        reason:
          "The radio question shows one set of instructions for both answers.",
      },
      "04-c": {
        category: "intentional",
        plan: "Check yes or no.",
        source: null,
        reason:
          "The radio question shows one set of instructions for both answers.",
      },
      "05-0": {
        category: "intentional",
        plan: "If any research performance site is designated or eligible to be designated as a historic place, if Yes, check the Yes box and then provide an explanation in the box provided in 5.a. Otherwise, check the No box. This field is required.",
        source: null,
        reason:
          "The radio question shows one set of instructions for both answers.",
      },
      "06-0": {
        category: "intentional",
        plan: "Indicate whether this project involves activities outside of the United States or partnerships with international collaborators. This field is required.",
        source: null,
        reason:
          "The radio question shows one set of instructions for both answers.",
      },
    },
    absentFromSource: {
      "01-a-1c": {
        category: "intentional",
        reason:
          "The DAT puts the instruction in a text row and lists eight separate checkboxes. The form labels the list “Exemption number” so an empty selection gives a readable error.",
      },
    },
    absentFromPlan: {
      "01-a-1d": exemption,
      "01-a-1e": exemption,
      "01-a-1f": exemption,
      "01-a-1g": exemption,
      "01-a-1h": exemption,
      "01-a-1i": exemption,
      "01-a-1j": exemption,
      "01-a-1k": exemption,
      "12-1": {
        category: "intentional",
        reason:
          "DAT 12-1 displays whether a file is attached. The file list supplies that information.",
      },
    },
    differingRules: {
      "12-0/maxOccurs": {
        category: "upstream",
        plan: 100,
        source: 1,
        reason:
          "The DAT describes one upload control that accepts up to 100 files. The plan records the file limit. The XSD allows any number.",
      },
    },
  },
  xsd: {
    differingRules: {
      "OtherAttachments/OtherAttachment/maxOccurs": {
        category: "upstream",
        plan: 100,
        source: "unbounded",
        reason:
          "The DAT limits this list to 100 files. The XSD permits an unbounded list.",
      },
    },
  },
  jsonSchemaVsXsd: {
    differingRules: {
      "human_subjects.exemption_numbers[]/enum": {
        category: "gap",
        plan: ["1", "2", "3", "4", "5", "6", "7", "8"],
        source: ["E1", "E2", "E3", "E4", "E5", "E6", "E7", "E8"],
        reason:
          "The comparison checks $match but misses map_values inside $each. The XML test checks all eight exemption codes.",
      },
    },
  },
};
