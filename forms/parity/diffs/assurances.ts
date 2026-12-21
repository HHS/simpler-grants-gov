import type { FormDiff, Pinned, Recorded } from "../harness/model.ts";
import { PREFILLED } from "./attestation.ts";
import { SHARED_HELP } from "./common.ts";

// Differences the SF-424B and SF-424D assurances share. Every variant asks the same four
// fields, so each form's record only pins its own DAT's field numbers and wording.

/** The fixed `glob:FormVersionIdentifier`, which the form writes but doesn't ask. */
const FORM_VERSION_IDENTIFIER: Recorded = {
  category: "intentional",
  reason:
    "Every submission writes the same form version, 1.1, so the form doesn't ask it. The XML mapping writes it as a fixed value (`$const`).",
};

/** A field the DAT requires and the XSD leaves optional. */
const DAT_REQUIRED: Recorded = {
  category: "upstream",
  reason:
    "The DAT requires this field, but the XSD makes it optional. The form follows the DAT.",
};

/** The hidden field that makes the title and organization read-only. */
const COVER_SHEET_FLAG: Recorded = {
  category: "intentional",
  reason:
    "Prefill sets this hidden field to true when the cover sheet has the applicant's legal name, which makes the title and organization read-only. The XML leaves it out.",
};

const requiredByDat: Pinned = { ...DAT_REQUIRED, plan: "yes", source: "no" };

/** The DAT's field numbers and help for the four fields, in DAT order. */
export interface AssuranceFields {
  signature: [field: string, help: string];
  title: [field: string, help: string];
  organization: [field: string, help: string];
  date: [field: string, help: string];
}

const POSTED = "Completed by Grants.gov upon submission.";

/**
 * The recorded differences of one assurances form.
 *
 * `copied` is whether Grants.gov copies the title and organization from the SF-424, which
 * every variant but SF-424B Individual does. `formVersionIdentifier` is whether its XSD
 * requires `glob:FormVersionIdentifier`.
 */
export function assuranceDiff(
  slug: string,
  fields: AssuranceFields,
  plan: { title: string; organization: string },
  options: { copied: boolean; formVersionIdentifier: boolean },
): FormDiff {
  const answered = options.copied ? PREFILLED : SHARED_HELP;
  const fixed = options.formVersionIdentifier
    ? { absentFromPlan: { FormVersionIdentifier: FORM_VERSION_IDENTIFIER } }
    : {};
  return {
    slug,
    xml: "xml-mapping",
    dat: {
      differingHelp: {
        [fields.signature[0]]: {
          ...SHARED_HELP,
          plan: POSTED,
          source: fields.signature[1],
        },
        [fields.title[0]]: {
          ...answered,
          plan: plan.title,
          source: fields.title[1],
        },
        [fields.organization[0]]: {
          ...answered,
          plan: plan.organization,
          source: fields.organization[1],
        },
        [fields.date[0]]: {
          ...SHARED_HELP,
          plan: POSTED,
          source: fields.date[1],
        },
      },
    },
    xsd: {
      ...fixed,
      differingRules: {
        "AuthorizedRepresentative/RepresentativeTitle/required": requiredByDat,
        "ApplicantOrganizationName/required": requiredByDat,
      },
    },
    xmlMappingVsXsd: fixed,
    jsonSchema: {
      absentFromPlan: { cover_sheet_has_org_name: COVER_SHEET_FLAG },
    },
    xmlMappingVsJsonSchema: {
      absentFromPlan: { cover_sheet_has_org_name: COVER_SHEET_FLAG },
    },
  };
}
