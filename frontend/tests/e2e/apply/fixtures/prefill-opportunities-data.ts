import { SF424_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/sf424-data";
import {
  fieldDefinitionsSF424Generated,
  SF424_GENERATED_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/sf424-generated-field-definitions";
import { SF424_R_R_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/sf424-r-r-data";
import {
  fieldDefinitionsSF424RR,
  SF424_R_R_REQUIRED_FIELD_ERRORS,
} from "tests/e2e/apply/fixtures/sf424-r-r-field-definitions";
import type { FormFillFieldDefinitions } from "tests/e2e/utils/common/types";
import type { FieldError } from "tests/e2e/utils/forms/verify-form-errors-utils";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

// build_automatic_opportunities.py seeds one opportunity for each generated cover sheet, with
// every form that lists the cover sheet in prefill_sources. Specs fill the cover sheet first,
// then check the answers that prefill copies into the other forms.

/** E2E-PREFILL-SF424: the SF-424 and the forms that prefill from it. */
export const PREFILL_SF424_OPPORTUNITY = {
  opportunityId: "72e0e07c-bb4e-5c88-bad4-da9a1559c3d3",
  opportunityNumber: "E2E-PREFILL-SF424",
};

/** E2E-PREFILL-SF424RR: the SF-424 (R&R) and the forms that prefill from it. */
export const PREFILL_SF424_R_R_OPPORTUNITY = {
  opportunityId: "05f907d3-5017-5a69-b691-c8552b1e1041",
  opportunityNumber: "E2E-PREFILL-SF424RR",
};

/**
 * Fill-data keys for a cover sheet's optional answers that no other form prefills from.
 * `prefillSources` lists field ID prefixes, like "contacts--project_director--".
 */
const optionalFieldsOutsidePrefill = (
  fields: FormFillFieldDefinitions,
  requiredFieldErrors: FieldError[],
  prefillSources: string[] = [],
): string[] => {
  const requiredFieldIds = new Set(
    requiredFieldErrors.flatMap(({ fieldId }) =>
      // A US address also requires a state and a ZIP code. An empty save omits their errors.
      fieldId.endsWith("--address--country")
        ? [
            fieldId,
            fieldId.replace(/country$/, "state"),
            fieldId.replace(/country$/, "zip_code"),
          ]
        : [fieldId],
    ),
  );
  return Object.entries(fields)
    .filter(([, definition]) => {
      const fieldId = definition.printTestId ?? definition.field;
      return (
        !requiredFieldIds.has(fieldId) &&
        !prefillSources.some((prefix) => fieldId.startsWith(prefix))
      );
    })
    .map(([key]) => key);
};

/**
 * Fill a cover sheet's required answers and the answers other forms prefill from, and skip
 * the rest. Each optional answer adds time to every prefill spec, and each optional upload
 * adds up to a minute in CI. The cover sheet's own specs fill every answer.
 */
const fillOnlyRequiredAndPrefillSources = (
  buildTestData: PrintViewFormData["buildTestData"],
  skippedFields: string[],
): Pick<PrintViewFormData, "buildTestData" | "skippedFields"> => ({
  skippedFields,
  buildTestData: (suffix) =>
    Object.fromEntries(
      Object.entries(buildTestData(suffix)).filter(
        ([key]) => !skippedFields.includes(key),
      ),
    ),
});

const SF424_TITLE =
  "E2E prefill from Application for Federal Assistance (SF-424)";

export const PREFILL_SF424_COVER_SHEET_DATA: PrintViewFormData = {
  ...SF424_GENERATED_OPPORTUNITY_DATA,
  ...PREFILL_SF424_OPPORTUNITY,
  expectedPrepopulatedFields: {
    ...SF424_GENERATED_OPPORTUNITY_DATA.expectedPrepopulatedFields,
    "opportunity--number": PREFILL_SF424_OPPORTUNITY.opportunityNumber,
    "opportunity--title": SF424_TITLE,
    "opportunity--competition--title": SF424_TITLE,
  },
  expectedSectionHeading: "1. Type of Submission",
  // The Project Abstract Summary prefills the applicant name and project title, which the
  // SF-424 requires
  ...fillOnlyRequiredAndPrefillSources(
    SF424_GENERATED_OPPORTUNITY_DATA.buildTestData,
    optionalFieldsOutsidePrefill(
      fieldDefinitionsSF424Generated,
      SF424_GENERATED_REQUIRED_FIELD_ERRORS,
    ),
  ),
};

export const PREFILL_SF424_R_R_COVER_SHEET_DATA: PrintViewFormData = {
  ...SF424_R_R_GENERATED_OPPORTUNITY_DATA,
  ...PREFILL_SF424_R_R_OPPORTUNITY,
  expectedSectionHeading: "1. Type of Submission",
  // The Senior/Key Person forms and NASA PI and AOR prefill the PD/PI and the AOR
  ...fillOnlyRequiredAndPrefillSources(
    SF424_R_R_GENERATED_OPPORTUNITY_DATA.buildTestData,
    optionalFieldsOutsidePrefill(
      fieldDefinitionsSF424RR,
      SF424_R_R_REQUIRED_FIELD_ERRORS,
      ["contacts--project_director--", "contacts--authorized_representative--"],
    ),
  ),
};

/**
 * Wraps a happy-path test data builder to leave out `prefilledFields`, which prefill fills
 * from the cover sheet and locks.
 */
export const withoutPrefilledFields =
  (
    buildTestData: (suffix: number) => Record<string, string>,
    prefilledFields: string[],
  ) =>
  (suffix: number): Record<string, string> =>
    Object.fromEntries(
      Object.entries(buildTestData(suffix)).filter(
        ([key]) => !prefilledFields.includes(key),
      ),
    );
