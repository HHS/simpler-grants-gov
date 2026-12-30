import * as XLSX from "xlsx";

import type { Fields, Rules } from "../model.ts";

/** Rows of the DAT that are not answers: headings, instructions, navigation buttons. */
const NOT_INPUTS = new Set(["label", "button"]);

/** Implementations whose list is fixed, so its "Max # of Chars" is not a length limit. */
const FIXED_LISTS = new Set(["popup"]);

/**
 * `*  Contact 1 Project Role:` -> `* Contact 1 Project Role`. The asterisk the DAT prints on
 * a required field is kept, so the label comparison can check it against the plan.
 */
const label = (text: string) =>
  text
    .replace(/^\s*\*\s*/, "* ")
    .replace(/:\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();

/** `4` -> 4; a bound the DAT spells in words, such as `Unbounded`, -> `"unbounded"`. */
const occurrences = (text: unknown): number | "unbounded" | undefined => {
  const value = String(text).trim();
  if (!value) return undefined;
  return /^\d+$/.test(value) ? Number(value) : "unbounded";
};

const header = (text: unknown) =>
  String(text).replace(/\s+/g, " ").trim().toLowerCase();

const COLUMNS = {
  field: "field #",
  label: "field label",
  required: "required?",
  dataType: "data type",
  max: "max # of chars or max value",
  maxOccurs: "maximum occurrences",
  implementation: "field implementation",
  help: "help tip",
} as const;

/**
 * The answers a Grants.gov Data Attribute Table (DAT) workbook describes, keyed by `Field #`.
 *
 * Only `maxLength` and `maxOccurs` are read as rules. The DAT's minimum characters and
 * minimum occurrences are 0 for every optional field and 1 for every required one, so they
 * restate requiredness; the XSD is the authority on `minLength`.
 */
export function datFields(workbook: Uint8Array): Fields {
  const book = XLSX.read(workbook);
  const sheet = book.Sheets["Form DAT"];
  if (!sheet) throw new Error(`no "Form DAT" sheet in ${book.SheetNames}`);
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
  });
  const start = rows.findIndex((row) => header(row[0]) === COLUMNS.field);
  if (start === -1) throw new Error('no "Field #" header row in the DAT');
  const names = rows[start].map(header);
  const fieldType = names.indexOf("field type");
  const agencyField = names.indexOf("agency field name");
  const column = (name: keyof typeof COLUMNS) => {
    const index = names.indexOf(COLUMNS[name]);
    if (index === -1)
      throw new Error(`no "${COLUMNS[name]}" column in the DAT`);
    return index;
  };
  const at = Object.fromEntries(
    Object.keys(COLUMNS).map((name) => [
      name,
      column(name as keyof typeof COLUMNS),
    ]),
  ) as Record<keyof typeof COLUMNS, number>;

  const fields: Fields = new Map();
  for (const row of rows.slice(start + 1)) {
    const id = String(row[at.field]).trim();
    const implementation = header(row[at.implementation]);
    // Some DATs render submission-owned values as labels. They still have a real
    // answer/XML element; ordinary headings and instructions do not.
    const populatedOutput =
      implementation === "label" &&
      fieldType !== -1 &&
      // DATs spell it "Post-Populated", "Post-populated" and "Post-populate".
      header(row[fieldType]).startsWith("post-populate");
    if (!id || (NOT_INPUTS.has(implementation) && !populatedOutput)) continue;
    // A radio row with no element of its own is one choice of the Radio Group above it.
    const choice =
      implementation === "radio" &&
      agencyField !== -1 &&
      !String(row[agencyField]).trim();
    if (choice) continue;
    const rules: Rules = {};
    const max = Number(row[at.max]);
    // For amounts, counts, and decimal rates the maximum column gives the highest value.
    // The XSD comparison checks numeric bounds.
    const type = header(row[at.dataType]);
    const numeric =
      type === "$" || type === "integer" || /^decimal\(\d+\)$/.test(type);
    if (
      !numeric &&
      String(row[at.max]).trim() &&
      !FIXED_LISTS.has(implementation)
    )
      rules.maxLength = max;
    const maxOccurs = occurrences(row[at.maxOccurs]);
    if (maxOccurs !== undefined) rules.maxOccurs = maxOccurs;
    const required = header(row[at.required]);
    // Some DATs leave the label blank and put the question's text on the Label row above.
    const text = label(String(row[at.label]));
    const unstated = [
      ...(numeric ? (["maxLength"] as const) : []),
      ...(text ? [] : (["label"] as const)),
    ];
    fields.set(id, {
      order: fields.size,
      label: text || undefined,
      help: String(row[at.help]).trim() || undefined,
      required:
        required === "yes" ? "yes" : required === "no" ? "no" : undefined,
      ...(unstated.length && { unstated }),
      ...(FIXED_LISTS.has(implementation) &&
        String(row[at.max]).trim() && { popupMax: max }),
      rules,
    });
  }
  return fields;
}
