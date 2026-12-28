import type { FormDiff, Pinned } from "../harness/model.ts";
import { SHARED_HELP } from "./common.ts";

const YEARS = [1, 2, 3, 4, 5, 6] as const;
const DECIMAL = "^[0-9]{1,5}([.][0-9]{1,2})?$";

const optionalUploadGroup: Pinned = {
  plan: 100,
  source: 1,
  category: "intentional",
  reason:
    "The DAT counts one optional upload control. The XSD allows up to 100 files in that group.",
};

const stringFte: Pinned = {
  plan: DECIMAL,
  source: null,
  category: "intentional",
  reason:
    "A decimal string preserves up to two decimal places, as the DAT specifies.",
};

const fteBound = (source: number): Pinned => ({
  ...stringFte,
  plan: null,
  source,
  reason:
    "The decimal string pattern enforces the same 0 to 99999.99 bounds as the XSD.",
});

const fiscalYearType: Pinned = {
  plan: null,
  source: "FYDataType",
  category: "intentional",
  reason:
    "The plan lists exactly the years in the published FYDataType enumeration.",
};

const conditionalTextLength: Pinned = {
  plan: 1,
  source: 0,
  category: "intentional",
  reason:
    "When an explanation is required, the form rejects empty text even though the XSD allows it.",
};

const yesNoHelp: Pinned = {
  ...SHARED_HELP,
  plan: "Select Yes or No.",
  source: "A selection is required.",
};

const role = {
  category: "intentional",
  reason:
    "The form groups the five DAT checkboxes into one list so applicants see a single error when they omit all roles. Each selected role writes its own Yes value in the XML.",
} as const;

export const DIFF: FormDiff = {
  slug: "nasa-other-project-information",
  xml: "xml-mapping",
  dat: {
    absentFromSource: {
      "4-1": {
        category: "intentional",
        reason:
          "DAT 4-1 is an instruction row. The form labels the five choices as an international participation role so the required error names the missing answer.",
      },
    },
    absentFromPlan: {
      "4-1-1": role,
      "4-1-2": role,
      "4-1-3": role,
      "4-1-4": role,
      "4-1-5": role,
    },
    differingHelp: {
      "2-0": yesNoHelp,
      "3-0": yesNoHelp,
      "4-0": yesNoHelp,
      "5-1": {
        plan: "4. Some NASA programs require that additional information be provided on a form template. NASA program-specific forms are found in the Application Instructions package that can be downloaded from grants.gov. The README file in that package provides reference documents for use when applying for NASA funding opportunities via Grants.gov. Attach a PDF using the template provided by NASA, if applicable.",
        source:
          "Attach file(s) using the appropriate buttons. The attached file should be in a PDF format, using the template provided by NASA.",
        category: "intentional",
        reason:
          "Item 4 explains where to find the template. It appears beside the upload.",
      },
    },
    differingRules: {
      "6-1/maxOccurs": optionalUploadGroup,
      "6-2/maxOccurs": optionalUploadGroup,
      "6-3/maxOccurs": optionalUploadGroup,
      ...Object.fromEntries(
        YEARS.map((year) => [
          `2-${year + 1}-2/maxLength`,
          {
            plan: null,
            source: 99999.99,
            category: "gap",
            reason:
              "The DAT reader treats the FTE maximum as a character limit. The decimal pattern enforces the numeric maximum of 99999.99.",
          } satisfies Pinned,
        ]),
      ),
    },
  },
  xsd: {
    differingRules: {
      ...Object.fromEntries(
        YEARS.flatMap((year) => {
          const row = `NASACivilServicePersonnel/FYFTE${year}`;
          const fte = `${row}/FTE${year}`;
          return [
            [`${row}/FY${year}/enumType`, fiscalYearType],
            [`${fte}/pattern`, stringFte],
            [`${fte}/minimum`, fteBound(0)],
            [`${fte}/maximum`, fteBound(99999.99)],
          ];
        }),
      ),
      "HistoricImpact/HistoricImpactEx/minLength": conditionalTextLength,
      "InternationalParticipation/InternationalParticipatioEx/minLength":
        conditionalTextLength,
    },
  },
  jsonSchemaVsXsd: {
    differingRules: {
      ...Object.fromEntries(
        YEARS.flatMap((year) => {
          const fte = `civil_service.full_time_equivalents${year}`;
          return [
            [`${fte}/minimum`, fteBound(0)],
            [`${fte}/maximum`, fteBound(99999.99)],
          ];
        }),
      ),
    },
  },
};
