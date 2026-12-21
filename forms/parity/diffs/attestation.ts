import type { Recorded } from "../harness/model.ts";

// Differences the attestation and certification forms share.

/** A signature or date Grants.gov fills in on submission, which the form doesn't ask. */
export const POST_POPULATED: Recorded = {
  category: "intentional",
  reason:
    "Grants.gov fills this in on submission, and so does the API's post-population rule (`signature` or `current_date`). The form shows it read-only and leaves it optional, since the applicant can't answer it. The rule fills it before the XML is written.",
};

/** An answer Grants.gov copies from another form in the package, which the applicant enters here. */
export const FORWARD_POPULATED: Recorded = {
  category: "intentional",
  reason:
    "Grants.gov copies this answer from the SF-424. The API has no rule that does that, so the applicant enters it, as on SGG's Lobbying form, with the question bank's help.",
};

/** An answer that the form copies from the cover sheet. */
export const PREFILLED: Recorded = {
  category: "intentional",
  reason:
    "The form copies this answer from the cover sheet, as Grants.gov does. It uses the question bank's help, which applies when there's no cover sheet answer to copy.",
};

/** The help of a signature or date, which explains how to fill it in on a paper copy. */
export const PAPER_COPY_HELP: Recorded = {
  category: "intentional",
  reason:
    "The DAT's help explains what to do on a paper copy. Simpler Grants only takes electronic applications, so the form uses the question bank's help.",
};
