import type { fieldDefinitionsCD511Generated } from "tests/e2e/apply/fixtures/cd511-generated-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";
import { toHappyPathSuffix } from "tests/e2e/utils/submission/print-view-utils";

/**
 * Happy-path test data builder for the CD511 Form. Generates unique values using a
 * numeric suffix to prevent collisions across runs.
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
 * Opportunity data for the CD511 Form, generated from forms/specs. Seeded as
 * E2E-CD511G by build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry.
 */
export const CD511_GENERATED_OPPORTUNITY_DATA: PrintViewFormData = {
  opportunityId: "0d3a155f-9fc4-41d5-85a9-c930377e9f57",
  opportunityNumber: "E2E-CD511G-ORG-IND-01",
  formKey: "cd511Generated",
  expectedPrepopulatedFields: {},
  buildTestData: buildCD511GeneratedHappyPathTestData,
};
