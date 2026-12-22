import { SF424_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/sf424-data";
import { SF424_R_R_GENERATED_OPPORTUNITY_DATA } from "tests/e2e/apply/fixtures/sf424-r-r-data";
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
};

// Skip the SF-424 (R&R)'s optional uploads, which its own specs check. Three more uploads
// push the prefill specs past their timeout in CI.
const SF424_R_R_OPTIONAL_UPLOADS = [
  "attachments--lobbying_disclosure",
  "attachments--pre_application",
  "attachments--cover_letter",
];

export const PREFILL_SF424_R_R_COVER_SHEET_DATA: PrintViewFormData = {
  ...SF424_R_R_GENERATED_OPPORTUNITY_DATA,
  ...PREFILL_SF424_R_R_OPPORTUNITY,
  expectedSectionHeading: "1. Type of Submission",
  buildTestData: (suffix) =>
    Object.fromEntries(
      Object.entries(
        SF424_R_R_GENERATED_OPPORTUNITY_DATA.buildTestData(suffix),
      ).filter(([key]) => !SF424_R_R_OPTIONAL_UPLOADS.includes(key)),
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
