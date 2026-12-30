import { fieldDefinitionsSF424B } from "tests/e2e/apply/fixtures/sf424b-field-definitions";
import type { fieldDefinitionsSf424BGenerated } from "tests/e2e/apply/fixtures/sf424b-generated-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { ReadonlyFieldCheck } from "tests/e2e/utils/submission/post-submission-utils";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";
import type { FormUnderTest } from "tests/e2e/utils/submission/scenarios-for-each-form";

// Readonly field checks derived from fill data - fieldIds match testIds in sf424b-field-definitions.ts
export const sf424BReadonlyFields = (
  testData: Record<string, string>,
): ReadonlyFieldCheck[] =>
  Object.entries(testData)
    .map(([dataKey, expectedValue]) => {
      const def =
        fieldDefinitionsSF424B[dataKey as keyof typeof fieldDefinitionsSF424B];
      const fieldId = def?.printTestId ?? def?.testId;
      return fieldId ? { fieldId, expectedValue } : null;
    })
    .filter((check): check is ReadonlyFieldCheck => check !== null);

/**
 * Happy-path test data builder for the SF-424B form.
 * Generates unique values using a numeric suffix to prevent collisions across runs.
 * signature and date_signed are excluded here since they're system
 * post-populated at submission time, not user-entered.
 */
export const buildSF424BHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    title: `Title ${shortSuffix}`,
    applicant_organization: `Org ${shortSuffix}`,
  } satisfies Partial<Record<keyof typeof fieldDefinitionsSF424B, string>>;
};

/**
 * Contains opportunity metadata and the form-specific test data builder.
 * Imported by load-opportunity-config.ts to build the opportunity registry.
 */
export const SF424B_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "dbd8b2c4-0d6b-48b6-9427-32ee7795f4d6",
  opportunityNumber: "E2E-SF424B-ORG-IND-01",
  formKey: "sf424b",
  // No opportunity-derived prepopulated fields in form_json.py
  expectedPrepopulatedFields: {},
  buildTestData: buildSF424BHappyPathTestData,
  // What the submission zip spec verifies per field (XML element and/or PDF text).
  // signature and date_signed are system post-populated; the spec supplies their values.
  submissionFields: {
    signature: { xmlElement: "SF424B:RepresentativeName", verifyInPdf: true },
    title: { xmlElement: "SF424B:RepresentativeTitle", verifyInPdf: true },
    applicant_organization: {
      xmlElement: "SF424B:ApplicantOrganizationName",
      verifyInPdf: true,
    },
    date_signed: { xmlElement: "SF424B:SubmittedDate", verifyInPdf: true },
  },
};

/**
 * Happy-path test data builder for the SF-424B generated from forms/specs.
 * Generates unique values using a numeric suffix to prevent collisions across runs.
 */
export const buildSF424BGeneratedHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    title: `Director ${shortSuffix}`,
  } satisfies Partial<
    Record<keyof typeof fieldDefinitionsSf424BGenerated, string>
  >;
};

/**
 * Opportunity data for the SF-424B generated from forms/specs. Seeded as E2E-SF424BG by
 * build_automatic_opportunities.py and seed_local_db.py.
 */
export const SF424B_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "28119664-7c2a-483b-ac37-ab790657ce7b",
  opportunityNumber: "E2E-SF424BG-ORG-IND-01",
  formKey: "sf424bGenerated",
  expectedPrepopulatedFields: {},
  buildTestData: buildSF424BGeneratedHappyPathTestData,
};

/**
 * SF-424B forms that the SF-424B specs run against.
 */
export const SF424B_OPPORTUNITIES: FormUnderTest[] = [
  {
    formLabel: "SF-424B",
    opportunityNumber: SF424B_OPPORTUNITY_DATA.opportunityNumber,
    formKey: SF424B_OPPORTUNITY_DATA.formKey,
  },
  {
    formLabel: "SF-424B (Generated)",
    opportunityNumber: SF424B_GENERATED_OPPORTUNITY_DATA.opportunityNumber,
    formKey: SF424B_GENERATED_OPPORTUNITY_DATA.formKey,
  },
];
