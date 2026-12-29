import type { FormDiff, Pinned, Recorded } from "../harness/model.ts";

const registryMinimum: Pinned = {
  plan: null,
  source: 0,
  category: "intentional",
  reason: "The DAT asks for four digits. The pattern excludes an empty string.",
};

const monthsLimit12: Pinned = {
  plan: null,
  source: 12,
  category: "intentional",
  reason:
    "The DAT column is the maximum number of months. The form enforces the numeric limit.",
};
const yesNoHelp: Pinned = {
  plan: "Select Yes or No.",
  source: null,
  category: "intentional",
  reason:
    "The shared Yes/No question supplies a selection instruction. The DAT leaves help blank.",
};
const requiredText: Pinned = {
  plan: 1,
  source: 0,
  category: "intentional",
  reason: "The field must contain text when required by the DAT.",
};
const emptyText: Pinned = {
  plan: null,
  source: 0,
  category: "intentional",
  reason:
    "The XSD spells out a zero minimum. Omitting the minimum allows the same empty string.",
};

const monthsMinimum: Pinned = {
  plan: null,
  source: 0,
  category: "intentional",
  reason:
    "The month field accepts decimal text. Its pattern excludes negative values.",
};
const stipendMaximum: Pinned = {
  plan: null,
  source: 12,
  category: "intentional",
  reason: "The stipend and supplementation patterns accept up to 12.00 months.",
};
const salaryMaximum: Pinned = {
  plan: null,
  source: 24,
  category: "intentional",
  reason: "The salary pattern accepts up to 24.00 months.",
};
const stipendPattern: Pinned = {
  plan: "^(([0-9]|1[01])([.][0-9]{1,2})?|12([.]0{1,2})?)$",
  source: null,
  category: "intentional",
  reason:
    "The XSD allows up to two decimal places. The form checks the exact text because checking a numeric multiple of 0.01 rejects 1.15.",
};
const salaryPattern: Pinned = {
  plan: "^(([0-9]|1[0-9]|2[0-3])([.][0-9]{1,2})?|24([.]0{1,2})?)$",
  source: null,
  category: "intentional",
  reason:
    "The XSD allows up to two decimal places. The form checks the exact text because checking a numeric multiple of 0.01 rejects 1.15.",
};

const sourceOnly: Record<string, Recorded> = {
  application_type: {
    category: "intentional",
    reason:
      "The R&R cover supplies the application type to determine which follow-up questions apply. It is submitted on the cover only.",
  },
};

export const DIFF: FormDiff = {
  xmlMappingVsJsonSchema: { absentFromPlan: sourceOnly },
  slug: "phs-fellowship-supplemental-form",
  xml: "xml-mapping",
  dat: {
    differingLabels: {
      "G-5-04": {
        plan: "Level",
        source: "* Level",
        category: "intentional",
        reason:
          "Level and Type are required within each support record. Applicants without prior support have no record.",
      },
      "G-5-05": {
        plan: "Type",
        source: "* Type",
        category: "intentional",
        reason:
          "Level and Type are required within each support record. Applicants without prior support have no record.",
      },
      "H-1-04": {
        plan: "Tuition and fees, year 1",
        source: "Year 1",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1-05": {
        plan: "Tuition and fees, year 2",
        source: "Year 2",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1-06": {
        plan: "Tuition and fees, year 3",
        source: "Year 3",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1-07": {
        plan: "Tuition and fees, year 4",
        source: "Year 4",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1-08": {
        plan: "Tuition and fees, year 5",
        source: "Year 5",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1-09": {
        plan: "Tuition and fees, year 6 (when applicable)",
        source: "Year 6 (when applicable)",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1-10": {
        plan: "Tuition and fees, total funds requested",
        source: "Total Funds Requested",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1a-04": {
        plan: "Childcare costs, year 1",
        source: "Year 1",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1a-05": {
        plan: "Childcare costs, year 2",
        source: "Year 2",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1a-06": {
        plan: "Childcare costs, year 3",
        source: "Year 3",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1a-07": {
        plan: "Childcare costs, year 4",
        source: "Year 4",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1a-08": {
        plan: "Childcare costs, year 5",
        source: "Year 5",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1a-09": {
        plan: "Childcare costs, year 6 (when applicable)",
        source: "Year 6 (when applicable)",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
      "H-1a-10": {
        plan: "Childcare costs, total funds requested",
        source: "Total Funds Requested",
        category: "intentional",
        reason:
          "The label names the cost so the two sets of year and total fields are distinguishable.",
      },
    },
    differingRules: {
      "G-3-3/maxLength": {
        plan: 7,
        source: null,
        category: "intentional",
        reason:
          "The form sets a seven-character limit for MM/YYYY. The DAT specifies the format but leaves the length column blank.",
      },
      "H-2-4/maxLength": {
        plan: null,
        source: 24,
        category: "intentional",
        reason:
          "The DAT column is the maximum number of months. The form enforces the numeric limit.",
      },
      "H-2-6-a-2/maxLength": monthsLimit12,
      "H-2-6-b-2/maxLength": monthsLimit12,
      "I-1/maxOccurs": {
        plan: 10,
        source: 1,
        category: "intentional",
        reason:
          "The DAT counts one Appendix group and allows ten files in its help. The XML group allows 100.",
      },
    },
    differingHelp: {
      "G-3-1": {
        plan: 'Select the type of degree sought during the proposed award, from the list of options provided. If the degree being sought does not appear on the list, please select the most appropriate "other" degree type from the list. Then enter the specific degree type in the field provided.',
        source:
          'Select the type of degree sought during the proposed award, from the list of options provided. If the degree being sought does not appear on the list, please select the most appropriate "other" degree type from the list. Then enter the specific degree type in the field provided. If you wish to reset and clear this information at any time, select the "Reset Entry" button, located to the right.',
        category: "intentional",
        reason:
          "The degree menu has a blank option. It has no Reset Entry button.",
      },
      "E-0-03": {
        plan: "Pre-populated from the Research & Related Other Project Information form. Indicates whether activities involving vertebrate animals are planned at some time during the proposed project.",
        source:
          "Pre-populated from the Research & Related Other Project Information form. Indicates whether activities involving vertebrate animals are planned at some time during the proposed project .",
        category: "intentional",
        reason: "Removed the space before the period.",
      },

      "G-1-09": {
        plan: "Enter each four-digit number from the NIH Human Embryonic Stem Cell Registry, such as 0004. To mark the numbers unavailable, delete all rows, including blank ones.",
        source:
          'Click "Add" button and enter the 4-digit registration number (e.g., 1234) for a specific stem cell line from the NIH Human Embryonic Stem Cell Registry.',
        category: "intentional",
        reason:
          "The example shows why leading zeros matter. Applicants must remove every entry before they can check the box.",
      },
      "E-0-09": yesNoHelp,
      "E-0-13": yesNoHelp,
      "G-1-02": yesNoHelp,
      "G-5": yesNoHelp,
      "G-6": {
        plan: "Select Yes if you have applied or plan to apply for other support that would overlap the period covered by this application.",
        source: null,
        category: "intentional",
        reason:
          "The DAT explains planned applications and overlapping support on the choices (G-6-1 and G-6-2). Show that guidance before applicants choose.",
      },
      "G-7-2": yesNoHelp,
    },
  },
  xsd: {
    differingRules: {
      "Budget/InstitutionalBaseSalary/NumberOfMonths/minimum": monthsMinimum,
      "Budget/InstitutionalBaseSalary/NumberOfMonths/maximum": salaryMaximum,
      "Budget/InstitutionalBaseSalary/NumberOfMonths/pattern": salaryPattern,
      "Budget/FederalStipendRequested/NumberOfMonths/minimum": monthsMinimum,
      "Budget/FederalStipendRequested/NumberOfMonths/maximum": stipendMaximum,
      "Budget/FederalStipendRequested/NumberOfMonths/pattern": stipendPattern,
      "Budget/SupplementationFromOtherSources/NumberOfMonths/minimum":
        monthsMinimum,
      "Budget/SupplementationFromOtherSources/NumberOfMonths/maximum":
        stipendMaximum,
      "Budget/SupplementationFromOtherSources/NumberOfMonths/pattern":
        stipendPattern,
      "OtherResearchTrainingPlan/EuthanasiaMethodDescription/minLength":
        requiredText,
      "AdditionalInformation/StemCells/CellLines/minLength": registryMinimum,
      "AdditionalInformation/StemCells/CellLines/pattern": {
        plan: "^[0-9]{4}$",
        source: null,
        category: "upstream",
        reason:
          "The DAT requests a four-digit registration number. The XSD only limits its length.",
      },
      "AdditionalInformation/GraduateDegreeSought/DegreeType/enumType": {
        plan: null,
        source: "DegreeTypeDataType",
        category: "intentional",
        reason:
          "The applicant chooses from the values in the named Grants.gov enumeration. JSON lists the values directly.",
      },
      "AdditionalInformation/GraduateDegreeSought/OtherDegreeTypeText/minLength":
        requiredText,
      "AdditionalInformation/GraduateDegreeSought/DegreeDate/pattern": {
        plan: "^(0[1-9]|1[0-2])/[0-9]{4}$",
        source: null,
        category: "upstream",
        reason:
          "The DAT requires MM/YYYY. The XSD accepts any seven characters, including 13/2028. The form accepts months 01 through 12.",
      },
      "AdditionalInformation/FieldOfTraining/enumType": {
        plan: null,
        source: "FieldOfTrainingDataType",
        category: "intentional",
        reason:
          "The applicant chooses from the values in the named Grants.gov enumeration. JSON lists the values directly.",
      },
      "AdditionalInformation/CurrentPriorNRSASupport/GrantNumber/minLength":
        emptyText,
      "AdditionalInformation/NonUSCitizen/enumType": {
        plan: null,
        source: "NonUSCitizenDataType",
        category: "intentional",
        reason:
          "The applicant chooses from the values in the named Grants.gov enumeration. JSON lists the values directly.",
      },
      "AdditionalInformation/FormerInstitution/minLength": emptyText,
      "Budget/TuitionAndFeesRequested/enumType": {
        plan: null,
        source: "YesNoDataType",
        category: "intentional",
        reason:
          "Applicants choose None Requested or Funds Requested as the DAT specifies. The XML mapping writes N: No or Y: Yes.",
      },
      "Budget/ChildcareCostsRequested/enumType": {
        plan: null,
        source: "YesNoDataType",
        category: "intentional",
        reason:
          "Applicants choose None Requested or Funds Requested as the DAT specifies. The XML mapping writes N: No or Y: Yes.",
      },
      "Budget/SupplementationFromOtherSources/Type/minLength": requiredText,
      "Budget/SupplementationFromOtherSources/Source/minLength": requiredText,
      "Budget/SupplementationFromOtherSources/Source/maxLength": {
        plan: 50,
        source: 60,
        category: "upstream",
        reason:
          "The DAT limits the funding source to 50 characters. The XSD allows 60.",
      },
      "Appendix/AttachedFile/maxOccurs": {
        plan: 10,
        source: 100,
        category: "upstream",
        reason:
          "The DAT counts one Appendix group and allows ten files in its help. The XML group allows 100.",
      },
    },
  },
  jsonSchemaVsXsd: {
    differingRules: {
      "institutional_base_salary.number_of_months/minimum": monthsMinimum,
      "institutional_base_salary.number_of_months/maximum": salaryMaximum,
      "federal_stipend_requested.number_of_months/minimum": monthsMinimum,
      "federal_stipend_requested.number_of_months/maximum": stipendMaximum,
      "supplementation_from_other_sources.number_of_months/minimum":
        monthsMinimum,
      "supplementation_from_other_sources.number_of_months/maximum":
        stipendMaximum,
      "registry_numbers[]/minLength": registryMinimum,
      "prior_support_records[].grant_number/minLength": emptyText,
      "former_institution/minLength": emptyText,
    },
  },
};
