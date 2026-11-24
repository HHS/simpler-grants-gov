import type { FormDiff, Pinned } from "../harness/model.ts";
import { attachmentListMax, RADIO_OPTIONS, YES_NO_BOOLEAN } from "./common.ts";

const YEARS = [1, 2, 3, 4, 5, 6] as const;
const DECIMAL = "^[0-9]{1,5}([.][0-9]{1,2})?$";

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
  category: "upstream",
  reason:
    "The XSD allows an empty element. The DAT requires an actual explanation when the answer is Yes.",
};

const yesNoPaths = [
  "civil_service.personnel_participate",
  "historic_impact.could_affect_historic_sites_or_objects",
  "international_participation.has_international_participation",
  "international_participation.principal_investigator",
  "international_participation.co_investigator",
  "international_participation.collaborator",
  "international_participation.equipment",
  "international_participation.facility",
];

export const DIFF: FormDiff = {
  slug: "nasa-other-project-information",
  xml: "xml-mapping",
  wording: {
    labels: {
      category: "intentional",
      reason:
        "The form stars required answers, labels each year and FTE control, and shortens explanation labels.",
    },
    help: {
      category: "intentional",
      reason:
        "The form uses the shared Yes/No help and focuses other help on what to enter and which file format to use.",
    },
  },
  dat: {
    absentFromPlan: Object.fromEntries(
      [2, 3, 4].flatMap((section) =>
        [1, 2].map((option) => [`${section}-0-${option}`, RADIO_OPTIONS]),
      ),
    ),
    differingRules: {
      "6-1/maxOccurs": attachmentListMax(100),
      "6-2/maxOccurs": attachmentListMax(100),
      "6-3/maxOccurs": attachmentListMax(100),
      ...Object.fromEntries(
        YEARS.map((year) => [
          `2-${year + 1}-2/maxLength`,
          {
            plan: null,
            source: 99999.99,
            category: "upstream",
            reason:
              "This DAT column gives a numeric maximum for FTE, not a length. The decimal pattern preserves that maximum.",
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
        yesNoPaths.map((path) => [
          `${path}/enum`,
          { ...YES_NO_BOOLEAN, plan: null, source: ["Y: Yes", "N: No"] },
        ]),
      ),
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
