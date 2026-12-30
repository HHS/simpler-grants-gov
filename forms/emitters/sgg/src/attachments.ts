import type { Model, ModelProperty, Program } from "@typespec/compiler";
import { xsdRoots } from "form-library-xml";
import { mappingDocument, mappingTargets } from "simpler-forms";

import type { Place } from "./formulas/index.js";
import { origin } from "./formulas/paths.js";
import type { Json } from "./formulas/rules.js";
import { reportDiagnostic } from "./lib.js";

/** An `$if` condition, and the path of the list that its paths are relative to (`[]` for the form). */
interface Condition {
  json: unknown;
  item: string[];
}

/**
 * The `when` of each attachment rule, from the form's XML mapping. The submission ZIP then
 * leaves out a file while the condition on every mapping of its field is false. A file can still be in the ZIP
 * and not the XML: a condition on one list item (`Item<>`) applies to the whole list, and
 * a condition the API can't check the same way writes no `when`.
 */
export class AttachmentConditions {
  /** The conditions on each read of a field, keyed by its path without list indexes. */
  private readonly reads = new Map<string, Condition[][]>();
  private readonly reported = new Set<ModelProperty>();

  constructor(
    private readonly p: Program,
    form: Model,
    name: (prop: ModelProperty) => string,
  ) {
    const document = xmlDocument(p, form, name);
    if (document) this.walk(document, [], []);
  }

  /**
   * Return `{ when }` for the attachment `prop` at `place`: the `$or` of the conditions on
   * each read. Return `{}` when the XML writes it unconditionally or never.
   */
  when(prop: ModelProperty, place: Place): Json {
    const reads = this.reads.get(place.at.join(".")) ?? [];
    if (!reads.length || reads.some((conditions) => !conditions.length))
      return {};
    const item = place.list ?? [];
    const options: unknown[] = [];
    for (const conditions of reads) {
      const json = conditions.map((c) => relocate(c, item));
      const outside = conditions.find((_, i) => json[i] === undefined);
      if (outside) {
        this.report(
          prop,
          `its XML condition uses each ${outside.item.join(".")} item, and the API checks an attachment's condition against the form or the attachment's own list item`,
        );
        return {};
      }
      if (json.some(blankSensitive)) {
        this.report(
          prop,
          "its XML condition uses Exists or a null value, and the XML generator and the API treat blank and null answers differently there",
        );
        return {};
      }
      options.push(json.length === 1 ? json[0] : { $and: json });
    }
    const unique = [
      ...new Map(options.map((o) => [JSON.stringify(o), o])).values(),
    ];
    return { when: unique.length === 1 ? unique[0] : { $or: unique } };
  }

  /** Record each `$get` below `node`, with the `$if` conditions above it. */
  private walk(node: unknown, conditions: Condition[], item: string[]): void {
    if (Array.isArray(node)) {
      for (const entry of node) this.walk(entry, conditions, item);
      return;
    }
    if (!node || typeof node !== "object") return;
    const object = node as Record<string, unknown>;
    if (typeof object.$get === "string") {
      const path = absolute(object.$get, item).join(".");
      this.reads.set(path, [...(this.reads.get(path) ?? []), conditions]);
      return;
    }
    if ("$literal" in object) return;
    if (object.$if) {
      const { condition, then, else: otherwise } = object.$if as Json;
      this.walk(then, [...conditions, { json: condition, item }], item);
      if (otherwise !== undefined)
        this.walk(
          otherwise,
          [...conditions, { json: { $not: condition }, item }],
          item,
        );
      return;
    }
    if (object.$each) {
      const { items, return: each } = object.$each as Json;
      this.walk(items, conditions, item);
      const list = (items as Json | undefined)?.$get;
      if (typeof list === "string")
        this.walk(each, conditions, absolute(list, item));
      return;
    }
    for (const value of Object.values(object))
      this.walk(value, conditions, item);
  }

  private report(prop: ModelProperty, reason: string): void {
    const target = origin(prop);
    if (this.reported.has(target)) return;
    this.reported.add(target);
    reportDiagnostic(this.p, {
      code: "attachment-condition-unsupported",
      target,
      format: { name: prop.name, reason },
    });
  }
}

/** The mapping document of `form` in the target whose root is an XSD TypeSpec model. */
function xmlDocument(
  p: Program,
  form: Model,
  name: (prop: ModelProperty) => string,
): unknown {
  const roots = xsdRoots(p);
  for (const target of mappingTargets(p)) {
    // simpler-forms' `$onValidate` reports the document's diagnostics.
    const { root, document } = mappingDocument(p, form, target, { name });
    if (root && roots.has(root)) return document;
  }
  return undefined;
}

/** The form path of `path` read inside `item`'s list item, without list indexes. */
function absolute(path: string, item: string[]): string[] {
  const steps = path.replace(/\[[^\]]*\]/g, "").split(".");
  if (steps[0] === "$$INPUT") return steps.slice(1);
  if (steps[0] === "$$CURRENT") return [...item, ...steps.slice(1)];
  return [...item, ...steps];
}

/**
 * Return `condition` with paths that start at `item`'s list item, or undefined when it reads
 * another list's item. A condition on the form uses `$$INPUT` paths.
 */
function relocate(condition: Condition, item: string[]): unknown {
  if (condition.item.join(".") === item.join(".")) return condition.json;
  if (condition.item.length) return undefined;
  return fromInput(condition.json);
}

/**
 * Whether `json` uses `$exists` or compares with `null`. The API's `$exists` is true for `""`
 * and `null`, and its `$is` is false when a side is `null` or missing, while the XML
 * generator's `exists` is false for both and its `equals` treats a missing answer as `null`.
 */
function blankSensitive(json: unknown): boolean {
  if (Array.isArray(json)) return json.some(blankSensitive);
  if (!json || typeof json !== "object") return false;
  const object = json as Record<string, unknown>;
  if ("$exists" in object) return true;
  const is = object.$is as Json | undefined;
  if (is && [is.left, is.right].flat().includes(null)) return true;
  return Object.values(object).some(blankSensitive);
}

/** Start each `$get` path in `json` at `$$INPUT`. */
function fromInput(json: unknown): unknown {
  if (Array.isArray(json)) return json.map(fromInput);
  if (!json || typeof json !== "object") return json;
  const object = json as Record<string, unknown>;
  if ("$literal" in object) return object;
  if (typeof object.$get === "string")
    return {
      $get: object.$get.startsWith("$$")
        ? object.$get.replace(/^\$\$CURRENT/, "$$$$INPUT")
        : `$$INPUT.${object.$get}`,
    };
  return Object.fromEntries(
    Object.entries(object).map(([key, value]) => [key, fromInput(value)]),
  );
}
