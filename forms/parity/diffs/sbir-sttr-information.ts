import type { FormDiff } from "../harness/model.ts";

export const DIFF: FormDiff = {
  slug: "sbir-sttr-information",
  xml: "xml-mapping",
  dat: {
    differingLabels: {
      "B-1": {
        plan: "SBC Control ID:",
        source: "SBC Control ID",
        category: "intentional",
        reason: "The plan retains the punctuation beside the input.",
      },
      "D-11": {
        plan: "Phase I Letter of Intent Number:",
        source: "Phase I Letter of Intent Number",
        category: "intentional",
        reason: "The plan retains the punctuation beside the input.",
      },
      "E-1": {
        plan: "Agency Topic/Subtopic:",
        source: "* Agency Topic/Subtopic",
        category: "intentional",
        reason:
          "The plan keeps the question wording. Validation checks whether the selected answers make it required.",
      },
      "F-02-4": {
        plan: "If yes, insert the names of the Federal laboratories/agencies:",
        source:
          "* If yes, insert the names of the Federal laboratories/agencies",
        category: "intentional",
        reason:
          "The plan keeps the question wording. Validation checks whether the selected answers make it required.",
      },
      "F-03-1": {
        plan: "3. Are you located in a HUBZone?",
        source:
          "3. Are you located in a HUBZone? To find out if your business is in a HUBZone, use the mapping utility provided by the Small Business Administration at its web site: http://www.sba.gov",
        category: "intentional",
        reason: "The label asks the HUBZone question directly.",
      },
      "F-04-4": {
        plan: "Explanation for work outside the United States",
        source:
          "If no, provide an explanation in an attached file. * Explanation",
        category: "intentional",
        reason:
          "The label identifies the document required when some work takes place outside the United States.",
      },
      "F-05-4": {
        plan: "If yes, insert the names of the other Federal agencies:",
        source: "* If yes, insert the names of the other Federal agencies",
        category: "intentional",
        reason:
          "The plan keeps the question wording. Validation checks whether the selected answers make it required.",
      },
      "F-08-1": {
        plan: "8. Commercialization Plan",
        source:
          "* 8. Commercialization Plan: The following applications require a Commercialization Plan: Phase I (DOE only), Phase II (all agencies), Phase I/II Fast-Track (all agencies). Include a Commercialization Plan in accordance with the agency announcement and/or agency-specific instructions. * Attach File",
        category: "intentional",
        reason:
          "The document name is the label. The help text explains which agencies and phases require it.",
      },
      "F-09-1": {
        plan: "9. Have you received SBIR Phase II awards from the Federal Government? If yes, provide a company commercialization history in accordance with agency-specific instructions using this attachment.",
        source:
          "* 9. Have you received SBIR Phase II awards from the Federal Government? If yes, provide a company commercialization history in accordance with agency-specific instructions using this attachment.",
        category: "intentional",
        reason:
          "The plan keeps the question wording. Validation checks whether the selected answers make it required.",
      },
      "F-09-4": {
        plan: "SBIR commercialization history",
        source: "* Attach File",
        category: "intentional",
        reason: "The label identifies the commercialization history document.",
      },
      "F-10-1": {
        plan: "10. Will the Project Director/Principal Investigator have his/her primary employment with the small business at the time of award?",
        source:
          "* 10. Will the Project Director/Principal Investigator have his/her primary employment with the small business at the time of award?",
        category: "intentional",
        reason:
          "The plan keeps the question wording. Validation checks whether the selected answers make it required.",
      },
      "F-11-1": {
        plan: "11. Please indicate whether the answer to BOTH of the following questions is TRUE: (1) Does the Project Director/Principal Investigator have a formal appointment or commitment either with the small business directly (as an employee or a contractor) OR as an employee of the Research Institution, which in turn has made a commitment to the small business through the STTR application process; AND (2) Will the Project Director/Principal Investigator devote at least 10% effort to the proposed project?",
        source:
          "* 11. Please indicate whether the answer to BOTH of the following questions is TRUE: (1) Does the Project Director/Principal Investigator have a formal appointment or commitment either with the small business directly (as an employee or a contractor) OR as an employee of the Research Institution, which in turn has made a commitment to the small business through the STTR application process; AND (2) Will the Project Director/Principal Investigator devote at least 10% effort to the proposed project?",
        category: "intentional",
        reason:
          "The plan keeps the question wording. Validation checks whether the selected answers make it required.",
      },
      "F-12-1": {
        plan: "12. In the joint research and development proposed in this project, does the small business perform at least 40% of the work and the research institution named in the application perform at least 30% of the work?",
        source:
          "* 12. In the joint research and development proposed in this project, does the small business perform at least 40% of the work and the research institution named in the application perform at least 30% of the work?",
        category: "intentional",
        reason:
          "The plan keeps the question wording. Validation checks whether the selected answers make it required.",
      },
      "F-13": {
        plan: "13. Provide UEI of non-profit research partner for STTR.",
        source: "* 13. Provide UEI of non-profit research partner for STTR.",
        category: "intentional",
        reason:
          "The plan keeps the question wording. Validation checks whether the selected answers make it required.",
      },
    },
    differingHelp: {
      "F-04-4": {
        plan: "Attach an explanation of the research and development that will take place outside the United States.",
        source:
          'If you have answered "no" to question 4 above, please prepare an explanation of the research and development that is being performed outside the United States, in a separate file. Then use the Add Attachment button to attach the file and complete this entry. When you click Add Attachment, browse to where you saved the file, select the appropriate file and then click Open to complete the action.',
        category: "intentional",
        reason:
          "Describe the file to upload using the form’s existing upload control.",
      },
      "F-08-1": {
        plan: "Attach a commercialization plan that follows the agency’s instructions. DOE requires it for Phase I. All agencies require it for Phase II and Fast-Track.",
        source:
          "The following applications require a Commercialization Plan: Phase I (DOE only), Phase II (all agencies), Phase I/II Fast-Track (all agencies). Include a Commercialization Plan in accordance with the agency announcement and/or agency-specific instructions. To attach a Commercialization Plan file, click the Add Attachment button, browse to where you saved the file, select the file, and then click Open.",
        category: "intentional",
        reason:
          "Describe the file to upload using the form’s existing upload control.",
      },
      "F-09-4": {
        plan: "Attach the company’s SBIR commercialization history. Follow the agency’s instructions.",
        source:
          'If you have answered "Yes" to question 9 above, please prepare a commercialization history in accordance with agency specific instructions, in a separate file. Then use the Add Attachment button to attach the file and complete this entry. When you click Add Attachment, browse to where you saved the file, select the appropriate file and then click Open to complete the action.',
        category: "intentional",
        reason:
          "Describe the file to upload using the form’s existing upload control.",
      },
    },
    differingRules: {
      "F-01-04/maxLength": {
        plan: null,
        source: 999,
        category: "intentional",
        reason:
          "The DAT puts 999 in the length column for an integer. The valid employee count is 1 through 999.",
      },
    },
  },
  xsd: {
    differingRules: {
      "SBCControlID/pattern": {
        plan: "^[0-9]{9}$",
        source: null,
        category: "intentional",
        reason:
          "DAT B-1 requires exactly nine digits. The XSD enforces the length only.",
      },
    },
  },
};
