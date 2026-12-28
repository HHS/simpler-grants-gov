import type { fieldDefinitionsCD511 } from "tests/e2e/apply/fixtures/cd511-field-definitions";
import type { fieldDefinitionsCD511Generated } from "tests/e2e/apply/fixtures/cd511-generated-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";
import type { FormUnderTest } from "tests/e2e/utils/submission/scenarios-for-each-form";

/**
 * Happy-path test data builder for the CD511 form. Generates unique values using a
 * numeric suffix to prevent collisions across runs. signature and submitted_date are
 * post-populated automatically and are not user-entered fields.
 */
export const buildCD511HappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    applicant_name: `Applicant Name ${shortSuffix}`,
    award_number: `NA26-${shortSuffix}`,
    project_name: `Project Name ${shortSuffix}`,
    contact_person_prefix: "Prefixtest",
    contact_person_first_name: `First Name ${shortSuffix}`,
    contact_person_middle_name: `Middle Name ${shortSuffix}`,
    contact_person_last_name: `Last Name ${shortSuffix}`,
    contact_person_suffix: "Suffixtest",
    contact_person_title: `Title ${shortSuffix}`,
  } satisfies Partial<Record<keyof typeof fieldDefinitionsCD511, string>>;
};

/**
 * Contains opportunity metadata, expected prepopulated field values, and the form-specific test data builder.
 * Seeded as E2E-CD511 by build_automatic_opportunities.py and seed_local_db.py.
 * Imported by load-opportunity-config.ts to build the opportunity registry.
 */
export const CD511_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "5b890089-2bb2-4123-82cd-3d321ca62efe",
  opportunityNumber: "E2E-CD511-ORG-IND-01",
  formKey: "cd511",
  expectedPrepopulatedFields: {},
  buildTestData: buildCD511HappyPathTestData,
};

/**
 * Happy-path test data builder for the CD511 Form generated from forms/specs. Generates
 * unique values using a numeric suffix to prevent collisions across runs.
 */
export const buildCD511GeneratedHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    awardNumber: `NA26-${shortSuffix}`,
    projectName: `Project ${shortSuffix}`,
    prefix: "Dr.",
    firstName: `First${shortSuffix}`,
    middleName: `Mid${shortSuffix}`,
    lastName: `Last${shortSuffix}`,
    suffix: "PhD",
    title: `Director ${shortSuffix}`,
  } satisfies Partial<
    Record<keyof typeof fieldDefinitionsCD511Generated, string>
  >;
};

/**
 * Opportunity data for the CD511 Form generated from forms/specs. Seeded as E2E-CD511G by
 * build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry.
 */
export const CD511_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "0d3a155f-9fc4-41d5-85a9-c930377e9f57",
  opportunityNumber: "E2E-CD511G-ORG-IND-01",
  formKey: "cd511Generated",
  expectedPrepopulatedFields: {},
  buildTestData: buildCD511GeneratedHappyPathTestData,
};

/**
 * Each CD511 form the CD511 specs run against, with the test IDs of the fields Grants.gov
 * fills on submission.
 */
export const CD511_OPPORTUNITIES = [
  {
    formLabel: "CD511",
    opportunityNumber: CD511_OPPORTUNITY_DATA.opportunityNumber,
    formKey: CD511_OPPORTUNITY_DATA.formKey,
    postPopulatedTestIds: ["signature", "submitted_date"],
  },
  {
    formLabel: "CD511 (Generated)",
    opportunityNumber: CD511_GENERATED_OPPORTUNITY_DATA.opportunityNumber,
    formKey: CD511_GENERATED_OPPORTUNITY_DATA.formKey,
    postPopulatedTestIds: ["signer--signature", "signer--date_signed"],
  },
] as const satisfies readonly (FormUnderTest & {
  postPopulatedTestIds: readonly string[];
})[];
