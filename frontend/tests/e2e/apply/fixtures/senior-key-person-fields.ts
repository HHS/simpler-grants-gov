import path from "path";
import type {
  FieldType,
  FormFillFieldDefinitions,
} from "tests/e2e/utils/common/types";
import type { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

// Shared by the Senior/Key Person forms generated from forms/specs. Each person's answers
// sit under the same paths, e.g. principal_investigator--name--first_name or
// senior_key_persons[0]--name--first_name, so one builder describes each person.

const TEST_UPLOAD_FILE = path.resolve(
  __dirname,
  "../../test-upload-files/sample-upload-kb.pdf",
);

/** The questions every Senior/Key Person profile asks, by path below the person. */
const PROFILE_FIELDS: Record<string, readonly [FieldType, string]> = {
  "name--prefix": ["text", "Prefix"],
  "name--first_name": ["text", "First Name"],
  "name--middle_name": ["text", "Middle Name"],
  "name--last_name": ["text", "Last Name"],
  "name--suffix": ["text", "Suffix"],
  title: ["text", "Position/Title"],
  department: ["text", "Department"],
  division: ["text", "Division"],
  project_role: ["dropdown", "Project Role"],
  "address--street1": ["text", "Street 1"],
  "address--street2": ["text", "Street 2"],
  "address--city": ["text", "City"],
  "address--county": ["text", "County"],
  "address--state": ["dropdown", "State"],
  "address--country": ["dropdown", "Country"],
  "address--zip_code": ["text", "Zip Code"],
  phone: ["text", "Phone Number"],
  fax: ["text", "Fax Number"],
  email: ["text", "E-mail"],
};

/**
 * Field definitions for one person, e.g. `personFields("senior_key_persons[0]", ...)`.
 * `extraFields` are the form's own questions, and `documents` its attachments.
 */
export function personFields(
  person: string,
  section: string,
  extraFields: Record<string, readonly [FieldType, string]>,
  documents: Record<string, string>,
): FormFillFieldDefinitions {
  const definitions: FormFillFieldDefinitions = {};
  for (const [field, [type, label]] of Object.entries({
    ...PROFILE_FIELDS,
    ...extraFields,
  })) {
    const id = `${person}--${field}`;
    definitions[id] =
      type === "dropdown"
        ? { selector: `[id="${id}"]`, type, section, field: label }
        : { testId: id, type, section, field: label };
  }
  for (const [field, label] of Object.entries(documents)) {
    const id = `${person}--${field}`;
    definitions[id] = {
      selector: `input[name="${id}-visible"][type="file"]`,
      type: "file",
      section,
      field: label,
    };
  }
  return definitions;
}

/**
 * Answers for one person's profile, with a file for each of `documents`. `suffix` makes
 * the person's name unique to the run.
 */
export function personAnswers(
  person: string,
  initials: string,
  projectRole: string,
  extraAnswers: Record<string, string>,
  documents: Record<string, string>,
  suffix: number,
): Record<string, string> {
  const answers: Record<string, string> = {
    "name--prefix": "Dr.",
    "name--first_name": `${initials} FIRST ${suffix}`,
    "name--middle_name": `${initials} MIDDLE NAME`,
    "name--last_name": `${initials} LAST ${suffix}`,
    "name--suffix": "Jr.",
    title: `${initials} TITLE`,
    department: `${initials} DEPARTMENT`,
    division: `${initials} DIVISION`,
    project_role: projectRole,
    "address--street1": `${initials} STREET1`,
    "address--street2": `${initials} STREET2`,
    "address--city": `${initials} CITY`,
    "address--county": `${initials} COUNTY`,
    "address--state": "AL: Alabama",
    "address--country": "United States",
    "address--zip_code": "123450000",
    phone: "1234567890",
    fax: "1234567890",
    email: "simpler-grants-e2e-tester@navapbc.com",
    ...extraAnswers,
  };
  for (const field of Object.keys(documents)) {
    answers[field] = TEST_UPLOAD_FILE;
  }
  return Object.fromEntries(
    Object.entries(answers).map(([field, value]) => [
      `${person}--${field}`,
      value,
    ]),
  );
}

/**
 * Errors from saving a profile empty. The frontend drops the PD/PI's empty name and
 * address, so the API reports each one missing and their errors start with "Name" or
 * "Address". `requiredDocuments` maps each required attachment to its title.
 */
export function principalInvestigatorRequiredErrors(
  requiredDocuments: Record<string, string>,
): FieldError[] {
  return Object.entries({
    "name--first_name": "Name First Name",
    "name--last_name": "Name Last Name",
    project_role: "Project Role",
    "address--street1": "Address Street 1",
    "address--city": "Address City",
    "address--country": "Address Country",
    phone: "Phone Number",
    email: "Email",
    ...requiredDocuments,
  }).map(([field, title]) => ({
    fieldId: `principal_investigator--${field}`,
    message: `${title} is required`,
  }));
}

/**
 * The PD/PI's answers that prefill copies from the SF-424 (R&R) project director, as the
 * SF-424 (R&R) happy-path test data fills them.
 */
const PREFILLED_PRINCIPAL_INVESTIGATOR: Record<string, string | RegExp> = {
  "name--prefix": "Dr.",
  "name--first_name": /^PD FIRST \d+$/,
  "name--middle_name": "M",
  "name--last_name": /^PD LAST \d+$/,
  "name--suffix": "Jr.",
  title: "PD TITLE",
  organization_name: "PD ORGANIZATION",
  department: "PD DEPARTMENT",
  division: "PD DIVISION",
  "address--street1": "PD STREET",
  "address--street2": "Suite 100",
  "address--city": "Boston",
  "address--county": "Suffolk",
  "address--zip_code": "02108-1234",
  phone: "6175550100",
  fax: "6175550199",
  email: "simpler-grants-e2e-tester@navapbc.com",
};

/** Prefilled PD/PI dropdowns. The print view has no test ID for a dropdown, so specs skip them. */
const PREFILLED_PRINCIPAL_INVESTIGATOR_DROPDOWNS = [
  "address--state",
  "address--country",
];

/**
 * The expected prefilled PD/PI answers for a Senior/Key Person form on E2E-PREFILL-SF424RR,
 * and a test data builder that leaves them out. Prefill locks them, so a spec can't fill
 * them.
 */
export function prefilledPrincipalInvestigator(
  buildTestData: (suffix: number) => Record<string, string>,
): Pick<
  PrintViewFormData,
  "expectedPrepopulatedFields" | "prefilledFields" | "buildTestData"
> {
  const person = (field: string) => `principal_investigator--${field}`;
  const prefilledFields = [
    ...Object.keys(PREFILLED_PRINCIPAL_INVESTIGATOR),
    ...PREFILLED_PRINCIPAL_INVESTIGATOR_DROPDOWNS,
  ].map(person);
  return {
    expectedPrepopulatedFields: Object.fromEntries(
      Object.entries(PREFILLED_PRINCIPAL_INVESTIGATOR).map(([field, value]) => [
        person(field),
        value,
      ]),
    ),
    prefilledFields,
    // Filter here instead of importing withoutPrefilledFields: its module loads Playwright,
    // and requiredFieldErrors.test.ts imports this file through the field definitions
    buildTestData: (suffix: number) =>
      Object.fromEntries(
        Object.entries(buildTestData(suffix)).filter(
          ([key]) => !prefilledFields.includes(key),
        ),
      ),
  };
}
