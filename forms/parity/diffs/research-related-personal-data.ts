import type { FormDiff, Pinned, Recorded } from "../harness/model.ts";
import { PREFILLED_HELP, SHARED_HELP } from "./common.ts";

const choice: Recorded = {
  category: "intentional",
  reason:
    "The DAT gives each checkbox its own row. The form collects the choices in one multi-select per person and writes one XML element for each selected value.",
};
const raceLimit: Pinned = {
  plan: 5,
  source: 20,
  category: "gap",
  reason:
    "The harness multiplies five race choices by four co-directors. Each person may select up to five.",
};
const disabilityLimit: Pinned = {
  plan: 4,
  source: 16,
  category: "gap",
  reason:
    "The harness multiplies four disability choices by four co-directors. Each person may select up to four.",
};
const namedEnum = (source: string): Pinned => ({
  plan: null,
  source,
  category: "intentional",
  reason:
    "The plan lists the choices. The XSD also names their type. The schema-to-XSD check compares the choice values.",
});
const coDirectorName: Pinned = {
  plan: "conditional",
  source: "yes",
  category: "intentional",
  reason:
    "The DAT marks the name required and specifies that this applies to each co-director entered. The plan says conditional because applicants can omit the entire list.",
};
export const DIFF: FormDiff = {
  slug: "research-related-personal-data",
  xml: "xml-mapping",
  dat: {
    absentFromPlan: {
      "03-01": choice,
      "03-02": choice,
      "03-03": choice,
      "03-04": choice,
      "03-05": choice,
      "03-06": choice,
      "05-01": choice,
      "05-02": choice,
      "05-03": choice,
      "05-04": choice,
      "05-05": choice,
      "05-06": choice,
      "10-01": choice,
      "10-02": choice,
      "10-03": choice,
      "10-04": choice,
      "10-05": choice,
      "10-06": choice,
      "12-01": choice,
      "12-02": choice,
      "12-03": choice,
      "12-04": choice,
      "12-05": choice,
      "12-06": choice,
    },
    differingRules: {
      "08-02/required": coDirectorName,
      "08-04/required": coDirectorName,
    },
    differingHelp: {
      "01-01": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The PD/PI's prefix.",
        source:
          "Enter the prefix (e.g., Mr., Mrs., Rev.) for the name of the PD/PI. Pre-populated from SF 424 R&R.",
      },
      "01-02": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The PD/PI's first name.",
        source:
          "Enter the first (given) name of the PD/PI. This field is required. Pre-populated from SF 424 R&R.",
      },
      "01-03": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The PD/PI's middle name.",
        source:
          "Enter the middle name of the PD/PI. Pre-populated from SF 424 R&R.",
      },
      "01-04": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The PD/PI's last name.",
        source:
          "Enter the last (family) name of the PD/PI. This field is required. Pre-populated from SF-424 R&R.",
      },
      "01-05": {
        ...PREFILLED_HELP,
        plan: "Pre-populated from the Application cover sheet. The PD/PI's suffix.",
        source:
          "Enter the suffix (e.g., Jr, Sr, PhD) for the name of the PD/PI. Pre-populated from SF 424 R&R.",
      },
      "08-01": {
        ...SHARED_HELP,
        plan: "Enter the prefix.",
        source:
          "Enter the prefix (e.g., Mr., Mrs., Rev.) for the name of the PD/PI.",
      },
      "08-02": {
        ...SHARED_HELP,
        plan: "Enter the first name.",
        source:
          "Enter the first (given) name of the PD/PI. This field is required.",
      },
      "08-03": {
        ...SHARED_HELP,
        plan: "Enter the middle name.",
        source: "Enter the middle name of the PD/PI.",
      },
      "08-04": {
        ...SHARED_HELP,
        plan: "Enter the last name.",
        source:
          "Enter the last (family) name of the PD/PI. This field is required.",
      },
      "08-05": {
        ...SHARED_HELP,
        plan: "Enter the suffix.",
        source:
          "Enter the suffix (e.g., Jr, Sr, PhD) for the name of the PD/PI.",
      },
    },
  },
  xsd: {
    differingRules: {
      "ProjectDirector/Gender/enumType": namedEnum("GenderType"),
      "ProjectDirector/Race/enumType": namedEnum("RaceType"),
      "ProjectDirector/Ethnicity/enumType": namedEnum("EthnicityType"),
      "ProjectDirector/DisabilityStatus/enumType": namedEnum(
        "DisablilityStatusType",
      ),
      "ProjectDirector/Citizenship/enumType": namedEnum("CitizenshipType"),
      "Co-ProjectDirector/Gender/enumType": namedEnum("GenderType"),
      "Co-ProjectDirector/Race/enumType": namedEnum("RaceType"),
      "Co-ProjectDirector/Ethnicity/enumType": namedEnum("EthnicityType"),
      "Co-ProjectDirector/DisabilityStatus/enumType": namedEnum(
        "DisablilityStatusType",
      ),
      "Co-ProjectDirector/Citizenship/enumType": namedEnum("CitizenshipType"),
      "Co-ProjectDirector/Race/maxOccurs": raceLimit,
      "Co-ProjectDirector/DisabilityStatus/maxOccurs": disabilityLimit,
    },
  },
  jsonSchema: {
    differingRules: {
      "co_project_directors[].race[]/maxOccurs": raceLimit,
      "co_project_directors[].disability_status[]/maxOccurs": disabilityLimit,
    },
  },
};
