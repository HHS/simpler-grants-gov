import type { FillFormConfig } from "tests/e2e/utils/common/types";
import { FORM_DEFAULTS } from "tests/e2e/utils/forms/form-defaults";

export const NASA_OTHER_PROJECT_INFORMATION_FORM_MATCHER =
  /NASA\s*[-–]\s*Other Project Information/i;

const CIVIL_SERVICE =
  "1. Will NASA civil service personnel work on this project?";
const HISTORIC_IMPACT =
  "2. Does this project have the potential to affect historic, archeological, or traditional cultural sites (such as Native American burial or ceremonial grounds) or historic objects (such as an historic aircraft or spacecraft)?";
const INTERNATIONAL_PARTICIPATION =
  "3. Does this proposed project involve any international participation, either a proposal submitted by a non-U.S. organization or a proposal from a U.S. organization with support from a non-U.S. organization in the form of participants, facilities, equipment, etc.";

const civilServiceId = "civil_service--answer";
const historicImpactId = "historic_impact--answer";
const internationalParticipationId =
  "project_international_participation--answer";

const yesRadio = (id: string, field: string) => ({
  selector: `input[name="${id}"][value="true"]`,
  printTestId: id,
  type: "radiobutton" as const,
  field,
});

export const NASA_OTHER_PROJECT_INFORMATION_FORM_CONFIG = {
  ...FORM_DEFAULTS,
  formName: NASA_OTHER_PROJECT_INFORMATION_FORM_MATCHER,
  omb: { ombNumber: "2700-0092", expirationDate: "09/30/2026" },
  fields: {
    civilService: yesRadio(civilServiceId, CIVIL_SERVICE),
    fiscalYear: {
      selector: "#civil_service--fiscal_year1",
      type: "dropdown",
      field: "Fiscal Year 1",
      printTestId: "civil_service--fiscal_year1",
    },
    fullTimeEquivalents: {
      selector: "#civil_service--full_time_equivalents1",
      type: "text",
      field: "NASA effort (FTE) for fiscal year 1",
      printTestId: "civil_service--full_time_equivalents1",
    },
    historicImpact: yesRadio(historicImpactId, HISTORIC_IMPACT),
    historicExplanation: {
      selector: "#historic_impact--explanation",
      type: "textarea",
      field: "2.a. If Yes, please explain",
      printTestId: "historic_impact--explanation",
    },
    internationalParticipation: yesRadio(
      internationalParticipationId,
      INTERNATIONAL_PARTICIPATION,
    ),
    roles: {
      testId: "project_international_participation--roles__combobox",
      type: "combo-box-input",
      field: "3.a. International participation role",
      printTestId: "project_international_participation--roles",
    },
    internationalExplanation: {
      selector: "#project_international_participation--explanation",
      type: "textarea",
      field: "3.b. If Yes, please explain",
      printTestId: "project_international_participation--explanation",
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

export const NASA_OTHER_PROJECT_INFORMATION_FOLLOW_UP_ERRORS = [
  {
    fieldId: "civil_service--full_time_equivalents2",
    message: "NASA effort (FTE) for fiscal year 2 is required",
  },
  {
    fieldId: "project_international_participation--roles",
    message: "3.a. International participation role is required",
  },
];
