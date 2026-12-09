import type { fieldDefinitionsNEHStateCouncils } from "tests/e2e/apply/fixtures/neh-state-councils-cover-sheet-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

/**
 * Happy-path test data for the Supplementary Cover Sheet for NEH State Councils: a
 * supplement, so the current grant number shows. `suffix` makes the grant number unique to
 * the run.
 */
export const buildNEHStateCouncilsHappyPathTestData = (
  suffix: number,
): Record<string, string> =>
  ({
    fieldOfStudy: "Literature: American Literature",
    organizationType: "Cal Humanities",
    applicationType: "Supplement",
    priorAwardNumber: `SO-${suffix}`,
    disciplines: "History: U.S. History",
  }) satisfies Partial<
    Record<keyof typeof fieldDefinitionsNEHStateCouncils, string>
  >;

/**
 * Opportunity data for the Supplementary Cover Sheet for NEH State Councils, generated from
 * forms/specs. Seeded as E2E-NEHSCG by build_automatic_opportunities.py and
 * seed_local_db.py. Imported by load-opportunity-config.ts to build the opportunity
 * registry.
 */
export const NEH_STATE_COUNCILS_GENERATED_OPPORTUNITY_DATA: PrintViewFormData =
  {
    opportunityId: "739b71d0-fa82-428d-a449-b9f183482e3a",
    opportunityNumber: "E2E-NEHSCG-ORG-IND-01",
    formKey: "nehStateCouncilsGenerated",
    expectedPrepopulatedFields: {},
    buildTestData: buildNEHStateCouncilsHappyPathTestData,
  };
