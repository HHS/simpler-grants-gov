import type { Pinned, Recorded } from "../harness/model.ts";

/** Records the agency supplements batch (#13340) shares. */

const NONEMPTY_TEXT: Recorded = {
  category: "intentional",
  reason:
    "The XSD accepts an empty string. The form requires at least one character in an answer; an applicant leaves the field blank instead, which leaves the element out of the XML.",
};

/** XSD paths whose `minLength` is 0, where the form requires 1. */
export const nonemptyText = (paths: string[]): Record<string, Pinned> =>
  Object.fromEntries(
    paths.map((path) => [
      `${path}/minLength`,
      { plan: 1, source: 0, ...NONEMPTY_TEXT },
    ]),
  );
