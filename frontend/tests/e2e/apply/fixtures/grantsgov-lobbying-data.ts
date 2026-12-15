import type { GRANTSGOV_LOBBYING_FORM_CONFIG } from "tests/e2e/apply/fixtures/grantsgov-lobbying-field-definitions";
import type { fieldDefinitionsGrantsGovLobbyingGenerated } from "tests/e2e/apply/fixtures/grantsgov-lobbying-generated-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";
import type { FormUnderTest } from "tests/e2e/utils/submission/scenarios-for-each-form";

/**
 * Happy-path test data builder for the Grants.gov Lobbying Form.
 * Generates unique values using a numeric suffix to prevent collisions across runs.
 * authorized_representative_signature and submitted_date are post-populated automatically
 * and are not user-entered fields.
 */
export const buildGrantsGovLobbyingHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    // Section 2 – Applicant's Organization
    organization_name: `Org ${shortSuffix}`,
    // Section 3 – Authorized Representative
    authorized_representative_name_prefix: `AR${shortSuffix}`,
    authorized_representative_name_first_name: `ARFirst${shortSuffix}`,
    authorized_representative_name_middle_name: `ARMid${shortSuffix}`,
    authorized_representative_name_last_name: `ARLast${shortSuffix}`,
    authorized_representative_name_suffix: `ARS${shortSuffix}`,
    authorized_representative_title: `ARTitle${shortSuffix}`,
  } satisfies Partial<
    Record<keyof typeof GRANTSGOV_LOBBYING_FORM_CONFIG.fields, string>
  >;
};

/**
 * Contains opportunity metadata, expected prepopulated field values, and the form-specific test data builder.
 * Imported by load-opportunity-config.ts to build the opportunity registry.
 */
export const GRANTSGOV_LOBBYING_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "552d5866-501a-40b6-b1ce-2efc7a2d3aa5",
  opportunityNumber: "E2E-GGLOB-ORG-IND-01",
  formKey: "grantsGovLobbying",
  expectedPrepopulatedFields: {},
  buildTestData: buildGrantsGovLobbyingHappyPathTestData,
};

/**
 * Happy-path test data builder for the Grants.gov Lobbying Form generated from forms/specs.
 * Generates unique values using a numeric suffix to prevent collisions across runs.
 */
export const buildGrantsGovLobbyingGeneratedHappyPathTestData = (
  suffix: number,
): Record<string, string> => {
  const shortSuffix = toHappyPathSuffix(suffix);

  return {
    organizationName: `Organization ${shortSuffix}`,
    prefix: "Dr.",
    firstName: `First${shortSuffix}`,
    middleName: `Mid${shortSuffix}`,
    lastName: `Last${shortSuffix}`,
    suffix: "PhD",
    title: `Director ${shortSuffix}`,
  } satisfies Partial<
    Record<keyof typeof fieldDefinitionsGrantsGovLobbyingGenerated, string>
  >;
};

/**
 * Opportunity data for the Grants.gov Lobbying Form generated from forms/specs. Seeded as
 * E2E-GGLOBG by build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry.
 */
export const GRANTSGOV_LOBBYING_GENERATED_OPPORTUNITY_DATA: PrintViewFormData =
  {
    opportunityId: "0813469f-c681-4071-b20c-841c75ab6d66",
    opportunityNumber: "E2E-GGLOBG-ORG-IND-01",
    formKey: "grantsGovLobbyingGenerated",
    expectedPrepopulatedFields: {},
    buildTestData: buildGrantsGovLobbyingGeneratedHappyPathTestData,
  };

/**
 * Each Grants.gov Lobbying Form the Lobbying specs run against, with the test IDs of the
 * fields Grants.gov fills on submission.
 */
export const GRANTSGOV_LOBBYING_OPPORTUNITIES = [
  {
    formLabel: "Grants.gov Lobbying Form",
    opportunityNumber: GRANTSGOV_LOBBYING_OPPORTUNITY_DATA.opportunityNumber,
    formKey: GRANTSGOV_LOBBYING_OPPORTUNITY_DATA.formKey,
    postPopulatedTestIds: [
      "authorized_representative_signature",
      "submitted_date",
    ],
  },
  {
    formLabel: "Grants.gov Lobbying Form (Generated)",
    opportunityNumber:
      GRANTSGOV_LOBBYING_GENERATED_OPPORTUNITY_DATA.opportunityNumber,
    formKey: GRANTSGOV_LOBBYING_GENERATED_OPPORTUNITY_DATA.formKey,
    postPopulatedTestIds: ["signer--signature", "signer--date_signed"],
  },
] as const satisfies readonly (FormUnderTest & {
  postPopulatedTestIds: readonly string[];
})[];
