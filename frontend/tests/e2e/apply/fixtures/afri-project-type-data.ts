import type { fieldDefinitionsAFRIProjectType } from "tests/e2e/apply/fixtures/afri-project-type-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

/**
 * Happy-path test data for the AFRI Project Type: a FASE strengthening seed grant, so every
 * conditional choice shows. The form has no free text, so `suffix` goes unused.
 */
export const buildAFRIProjectTypeHappyPathTestData = (
  _suffix: number,
): Record<string, string> =>
  ({
    projectType: "Research",
    grantType: "Food and Agriculture Science Enhancement (FASE)",
    faseType: "Strengthening",
    strengtheningType: "Strengthening Seed",
  }) satisfies Partial<
    Record<keyof typeof fieldDefinitionsAFRIProjectType, string>
  >;

/**
 * Opportunity data for the AFRI Project Type, generated from forms/specs. Seeded as
 * E2E-AFRIG by build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry.
 */
export const AFRI_PROJECT_TYPE_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "87a35aac-ee64-4019-aca1-fdc598e7c1c4",
  opportunityNumber: "E2E-AFRIG-ORG-IND-01",
  formKey: "afriProjectTypeGenerated",
  expectedPrepopulatedFields: {},
  buildTestData: buildAFRIProjectTypeHappyPathTestData,
};
