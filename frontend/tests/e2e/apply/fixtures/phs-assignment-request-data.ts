import type { fieldDefinitionsPHSAssignmentRequest } from "tests/e2e/apply/fixtures/phs-assignment-request-field-definitions";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

/**
 * Happy-path test data for the PHS Assignment Request Form. `suffix` makes the answers
 * unique to the run.
 */
export const buildPHSAssignmentRequestHappyPathTestData = (
  suffix: number,
): Record<string, string> =>
  ({
    rationale: `The project studies immune responses to tumors. Run ${suffix}.`,
    reviewersToAvoid: `Dr. Smith ${suffix}, who leads a competing trial.`,
  }) satisfies Partial<
    Record<keyof typeof fieldDefinitionsPHSAssignmentRequest, string>
  >;

/**
 * Opportunity data for the PHS Assignment Request Form, generated from forms/specs. Seeded
 * as E2E-PHSARG by build_automatic_opportunities.py and seed_local_db.py. Imported by
 * load-opportunity-config.ts to build the opportunity registry.
 */
export const PHS_ASSIGNMENT_REQUEST_GENERATED_OPPORTUNITY_DATA: PrintViewFormData =
  {
    opportunityId: "c11b34b3-91c4-42a0-baa7-69ac6853a36d",
    opportunityNumber: "E2E-PHSARG-ORG-IND-01",
    formKey: "phsAssignmentRequestGenerated",
    expectedPrepopulatedFields: {},
    buildTestData: buildPHSAssignmentRequestHappyPathTestData,
  };
