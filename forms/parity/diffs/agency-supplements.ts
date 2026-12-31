import type { Pinned, Recorded } from "../harness/model.ts";

/** Records shared across the agency supplements batch (#13340). */

const NONEMPTY_TEXT: Recorded = {
  category: "intentional",
  reason:
    "The XSD accepts an empty string, but the form requires at least one character. If the applicant leaves the field blank, the element is left out of the XML.",
};

/** XSD paths with a `minLength` of 0, where the form requires 1. */
export const nonemptyText = (paths: string[]): Record<string, Pinned> =>
  Object.fromEntries(
    paths.map((path) => [
      `${path}/minLength`,
      { plan: 1, source: 0, ...NONEMPTY_TEXT },
    ]),
  );
