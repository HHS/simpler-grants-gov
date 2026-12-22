import { PREFILL_SF424_R_R_OPPORTUNITY } from "tests/e2e/apply/fixtures/prefill-opportunities-data";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

import { RR_KEY_PERSON_EXPANDED_DOCUMENTS } from "./rr-key-person-expanded-field-definitions";
import {
  personAnswers,
  prefilledPrincipalInvestigator,
} from "./senior-key-person-fields";

// The R&R Senior/Key Person Profile (Expanded) generated from forms/specs. It has no
// hand-written form, so it has an opportunity of its own (E2E-RRKPEG).

const extraAnswers = (initials: string) => ({
  organization_name: `${initials} ORGANIZATION`,
  credential: `${initials} CREDENTIAL`,
  degree_type: "PhD",
  degree_year: "2004",
});

/**
 * Happy-path test data for the PD/PI and one senior/key person, with their documents.
 */
export const buildRRKeyPersonExpandedHappyPathTestData = (
  suffix: number,
): Record<string, string> => ({
  ...personAnswers(
    "principal_investigator",
    "PI",
    "PD/PI",
    extraAnswers("PI"),
    RR_KEY_PERSON_EXPANDED_DOCUMENTS,
    suffix,
  ),
  ...personAnswers(
    "senior_key_persons[0]",
    "SK",
    "Co-Investigator",
    extraAnswers("SK"),
    RR_KEY_PERSON_EXPANDED_DOCUMENTS,
    suffix,
  ),
});

export const RR_KEY_PERSON_EXPANDED_GENERATED_OPPORTUNITY_DATA: PrintViewFormData =
  {
    opportunityId: "60993a94-d03a-4fcd-a97d-59608282c1c4",
    opportunityNumber: "E2E-RRKPEG-ORG-IND-01",
    formKey: "rrKeyPersonExpandedGenerated",
    expectedPrepopulatedFields: {},
    buildTestData: buildRRKeyPersonExpandedHappyPathTestData,
  };

/** Opportunity data for the form on E2E-PREFILL-SF424RR, after the SF-424 (R&R). */
export const RR_KEY_PERSON_EXPANDED_PREFILL_OPPORTUNITY_DATA: PrintViewFormData =
  {
    ...RR_KEY_PERSON_EXPANDED_GENERATED_OPPORTUNITY_DATA,
    ...PREFILL_SF424_R_R_OPPORTUNITY,
    ...prefilledPrincipalInvestigator(
      buildRRKeyPersonExpandedHappyPathTestData,
    ),
  };
