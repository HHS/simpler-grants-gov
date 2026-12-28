import { ARRAY, render, type Json } from "../model.ts";
import { link, type XmlTransformFields } from "./xmlTransform.ts";

// An index (`types[0]`) reads one entry of a list, so it stands for any item; a range
// (`sites[1:]`) is still the list.
const steps = (path: string) =>
  path === "."
    ? []
    : path.split(".").flatMap((segment) => {
        const [name, ...brackets] = segment.split("[");
        return [
          ...(name ? [name] : []),
          ...brackets.filter((b) => !b.includes(":")).map(() => ARRAY),
        ];
      });
const json = (item: string[], path: string) =>
  render([...item, ...steps(path)]);

/** The field a value reads, if it reads one: through a transform, match or when. */
const fieldOf = (value: unknown): string | undefined => {
  if (!value || typeof value !== "object") return undefined;
  const v = value as Json;
  if (typeof v.$field === "string") return v.$field;
  if (v.$transform) return fieldOf((v.$transform as Json).value);
  if (v.$required) return fieldOf(v.$required);
  if (v.$match) return fieldOf((v.$match as Json).value);
  if (v.$when)
    return fieldOf((v.$when as Json).then) ?? fieldOf((v.$when as Json).else);
  return undefined;
};

// A checkbox can write a fixed value for each selected option. Only a single
// contains test identifies the list. Other conditions can gate the whole group.
function optionList(when: Json): string | undefined {
  if (when.then?.$const === undefined || when.else !== undefined) return;
  const tests: Json[] = when.condition.all ?? [when.condition];
  if (tests.some((test) => !test.operator)) return;
  const options = tests.filter((test) => test.operator === "contains");
  if (options.length === 1) return options[0].field;
}

/**
 * The fields an XML mapping (`xml-mapping.json`) maps, keyed as `xmlTransformFields` keys an
 * XML transform's, so the same comparisons read either.
 *
 * The mapping is shaped like the XML, so the element path is the path of keys to a value,
 * without namespace prefixes; the JSON path is the value's `field` or `attachment`, below
 * any `each` it sits in (`[]` for the list's items). Attributes aren't fields, and both
 * branches of a `when` are walked.
 */
export function xmlMappingFields(mapping: Json): XmlTransformFields {
  const fields: XmlTransformFields = {
    byJsonPath: new Map(),
    byXmlPath: new Map(),
    byLink: new Map(),
  };
  let order = 0;

  const add = (jsonPath: string, xmlPath: string) => {
    const field = { order: order++, rules: {} };
    fields.byJsonPath.set(jsonPath, field);
    fields.byXmlPath.set(xmlPath, field);
    fields.byLink.set(link(jsonPath, xmlPath), field);
  };

  /** `value`, written as the element at `xml`, inside the list item at `item`. */
  const visit = (value: unknown, xml: string[], item: string[]): void => {
    if (!value || typeof value !== "object") return; // a literal `case` entry
    const v = value as Json;
    const xmlPath = xml.join("/");
    if (typeof v.$field === "string") return add(json(item, v.$field), xmlPath);
    if (typeof v.$attachment === "string")
      return add(json(item, v.$attachment), xmlPath);
    if ("$const" in v) return;
    if (v.$transform) return visit((v.$transform as Json).value, xml, item);
    // Written empty when unanswered, but it's the same field at the same element.
    if (v.$required) return visit(v.$required, xml, item);
    if (v.$match) {
      // The element reads the matched field, and any field a branch reads.
      const match = v.$match as Json;
      visit(match.value, xml, item);
      for (const branch of [
        ...Object.values(match.case as Json),
        match.default,
      ])
        visit(branch, xml, item);
      return;
    }
    if (v.$each) {
      const each = v.$each as Json;
      const items = fieldOf(each.items) ?? "";
      return visit(each.map, xml, [...item, ...steps(items), ARRAY]);
    }
    if (v.$when) {
      const when = v.$when as Json;
      const list = optionList(when);
      if (list) return add(render([...item, ...steps(list), ARRAY]), xmlPath);
      visit(when.then, xml, item);
      visit(when.else, xml, item);
      return;
    }
    for (const [key, child] of Object.entries(v)) {
      if (key.startsWith("@")) continue;
      visit(child, [...xml, key.replace(/^[^:]*:/, "")], item);
    }
  };

  const [content] = Object.values(mapping.root as Json);
  visit(content as Json, [], []);
  return fields;
}

/** An answer's code in the XML, or undefined for an answer the match has no case for. */
export type Code = (answer: string) => unknown;

/**
 * The code a `$match` writes for each answer, keyed by the matched field's JSON path as
 * `xmlMappingFields` keys it. An answer `case` doesn't list is written as the default: the
 * answer itself when the default is the same field, or the default's fixed value.
 */
export function xmlMappingCodes(mapping: Json): Map<string, Code> {
  const codes = new Map<string, Code>();
  const visit = (value: unknown, item: string[]): void => {
    if (!value || typeof value !== "object") return;
    const v = value as Json;
    if (v.$match) {
      const match = v.$match as Json;
      const field = (match.value as Json | undefined)?.$field;
      const cases = match.case as Record<string, unknown>;
      const fallback = match.default;
      const passes =
        typeof fallback === "object" && (fallback as Json)?.$field === field;
      if (typeof field === "string")
        codes.set(json(item, field), (answer) =>
          answer in cases ? cases[answer] : passes ? answer : fallback,
        );
      return;
    }
    if (v.$each) {
      const each = v.$each as Json;
      const items = fieldOf(each.items) ?? "";
      return visit(each.map, [...item, ...steps(items), ARRAY]);
    }
    for (const child of Object.values(v)) visit(child, item);
  };
  visit(mapping.root, []);
  return codes;
}
