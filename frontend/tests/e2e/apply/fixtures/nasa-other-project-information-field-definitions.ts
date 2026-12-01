import type { FillFormConfig } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";

export const NASA_OTHER_PROJECT_INFORMATION_FORM_MATCHER =
  /NASA\s*[-–]\s*Other Project Information/i;

const CIVIL_SERVICE =
  "1. Will NASA civil service personnel work on this project?";
const HISTORIC_IMPACT =
  "2. Does this project have the potential to affect historic, archeological, or traditional cultural sites (such as Native American burial or ceremonial grounds) or historic objects (such as a historic aircraft or spacecraft)?";
const INTERNATIONAL_PARTICIPATION =
  "3. Does this proposed project involve any international participation, either a proposal submitted by a non-U.S. organization or a proposal from a U.S. organization with support from a non-U.S. organization in the form of participants, facilities, equipment, etc.?";

const civilServiceId = "civil_service--personnel_participate";
const historicImpactId =
  "historic_impact--could_affect_historic_sites_or_objects";
const internationalParticipationId =
  "international_participation--has_international_participation";

const yesRadio = (id: string, field: string) => ({
  selector: `input[name="${id}"][value="true"]`,
  printTestId: id,
  type: "radiobutton" as const,
  field,
});

export const NASA_OTHER_PROJECT_INFORMATION_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: NASA_OTHER_PROJECT_INFORMATION_FORM_MATCHER,
  fields: {
    civilService: yesRadio(civilServiceId, CIVIL_SERVICE),
    fiscalYear: {
      selector: "#civil_service--fiscal_year1",
      type: "dropdown",
      field: "Fiscal year 1",
      printTestId: "civil_service--fiscal_year1",
    },
    fullTimeEquivalents: {
      selector: "#civil_service--full_time_equivalents1",
      type: "text",
      field: "Full-time equivalents (FTE) for fiscal year 1",
      printTestId: "civil_service--full_time_equivalents1",
    },
    historicImpact: yesRadio(historicImpactId, HISTORIC_IMPACT),
    historicExplanation: {
      selector: "#historic_impact--explanation",
      type: "textarea",
      field: "2.a. Explanation",
      printTestId: "historic_impact--explanation",
    },
    internationalParticipation: yesRadio(
      internationalParticipationId,
      INTERNATIONAL_PARTICIPATION,
    ),
    equipment: {
      selector:
        'input[name="international_participation--equipment"][type="checkbox"]',
      type: "checkbox",
      field: "Equipment",
      printTestId: "international_participation--equipment",
    },
    internationalExplanation: {
      selector: "#international_participation--explanation",
      type: "textarea",
      field: "3.b. Explanation",
      printTestId: "international_participation--explanation",
    },
    programSpecificData: {
      selector: 'input[name="program_specific_data-visible"][type="file"]',
      type: "file",
      field: "Program Specific Data",
    },
  },
} satisfies FillFormConfig;

export const NASA_OTHER_PROJECT_INFORMATION_REQUIRED_FIELD_ERRORS = [
  {
    fieldId: civilServiceId,
    message: `${CIVIL_SERVICE.replace("?", "")} is required`,
  },
  {
    fieldId: historicImpactId,
    message: `${HISTORIC_IMPACT.replace("?", "")} is required`,
  },
  {
    fieldId: internationalParticipationId,
    message: `${INTERNATIONAL_PARTICIPATION.replace("?", "")} is required`,
  },
];
