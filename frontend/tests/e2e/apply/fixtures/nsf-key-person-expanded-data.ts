import { PREFILL_SF424_R_R_OPPORTUNITY } from "tests/e2e/apply/fixtures/prefill-opportunities-data";
import type { PrintViewFormData } from "tests/e2e/utils/submission/opportunity-print-view.types";

import { NSF_KEY_PERSON_EXPANDED_DOCUMENTS } from "./nsf-key-person-expanded-field-definitions";
import {
  personAnswers,
  prefilledPrincipalInvestigator,
} from "./senior-key-person-fields";

// The NSF Senior/Key Person Profile (Expanded) generated from forms/specs. It has no
// hand-written form, so it has an opportunity of its own (E2E-NSFKPEG).

/**
 * Happy-path test data for the PD/PI and one senior/key person, with their documents.
 */
export const buildNSFKeyPersonExpandedHappyPathTestData = (
  suffix: number,
): Record<string, string> => ({
  ...personAnswers(
    "principal_investigator",
    "PI",
    "PD/PI",
    { organization_name: "PI ORGANIZATION", nsf_id: "000123456" },
    NSF_KEY_PERSON_EXPANDED_DOCUMENTS,
    suffix,
  ),
  ...personAnswers(
    "senior_key_persons[0]",
    "SK",
    "Other Senior Personnel",
    { organization_uei: "ABCDEFGHIJKL", nsf_id: "000654321" },
    NSF_KEY_PERSON_EXPANDED_DOCUMENTS,
    suffix,
  ),
});

export const NSF_KEY_PERSON_EXPANDED_GENERATED_OPPORTUNITY_DATA: PrintViewFormData =
  {
    opportunityId: "7b0b7e69-0943-429e-b380-ebaf69985400",
    opportunityNumber: "E2E-NSFKPEG-ORG-IND-01",
    formKey: "nsfKeyPersonExpandedGenerated",
    expectedPrepopulatedFields: {},
    buildTestData: buildNSFKeyPersonExpandedHappyPathTestData,
  };

/** Opportunity data for the form on E2E-PREFILL-SF424RR, after the SF-424 (R&R). */
export const NSF_KEY_PERSON_EXPANDED_PREFILL_OPPORTUNITY_DATA: PrintViewFormData =
  {
    ...NSF_KEY_PERSON_EXPANDED_GENERATED_OPPORTUNITY_DATA,
    ...PREFILL_SF424_R_R_OPPORTUNITY,
    ...prefilledPrincipalInvestigator(
      buildNSFKeyPersonExpandedHappyPathTestData,
    ),
  };
