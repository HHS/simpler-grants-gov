/**
 * Rewrite the `$`-JSON simpler-forms' `mappingDocument` writes into the words
 * `xml-mapping.json` uses (`runtime/format.ts`):
 *
 *   $get                  $field
 *   $if                   $when, with its condition as a record
 *   $lookup               $match, with `in` as `case` and `else` as `default`
 *   $transform            $transform, with its value rewritten
 *   a literal             $const
 *
 * A condition record names one field, so a condition that compares two fields, or reads
 * anything but a field, can't be written. `rewriteValue` and `rewriteCondition` throw
 * `Unwritable` for those, and the caller reports it.
 */
import type { Branch, Condition, Value } from "../runtime/format.js";

/** A `$`-JSON node that has no `xml-mapping.json` form. */
export class Unwritable extends Error {}

/** A read of `$$INPUT.<path>`: a form field outside the current list item. */
export class OutOfScope extends Unwritable {
  constructor(readonly path: string) {
    super(`reads $$INPUT.${path}, outside the list item`);
  }
}

/** A JSON value, as `mappingDocument` writes one. */
type Json = unknown;

/** Return `node`'s word and argument when it's a one-key `$` object, such as `{ $get: "a" }`. */
export function word(node: Json): [string, Json] | undefined {
  if (!node || typeof node !== "object" || Array.isArray(node)) return;
  const keys = Object.keys(node);
  if (keys.length !== 1 || !keys[0].startsWith("$")) return;
  return [keys[0], (node as Record<string, Json>)[keys[0]]];
}

/**
 * Return the path a `$get` reads, or a slice of a list as `sites[1:]`. Throw for a path
 * outside the current list item.
 */
export function fieldPath(node: Json): string | undefined {
  const [name, path] = word(node) ?? [];
  if (name === "$filter") return slicePath(path);
  if (name !== "$get") return undefined;
  if (typeof path === "string" && path.startsWith("$$INPUT."))
    throw new OutOfScope(path.slice("$$INPUT.".length));
  if (typeof path !== "string" || path.startsWith("$$"))
    throw new Unwritable(`reads ${String(path)}, outside the list item`);
  return path;
}

/**
 * Return `Slice<list, start, stop>` as `list[start:stop]`: a `$filter` of a field on
 * `$$INDEX` at least `start` and, with `stop`, less than it.
 */
function slicePath(argument: Json): string | undefined {
  const { items, where } = (argument ?? {}) as Record<string, Json>;
  const path = fieldPath(items);
  if (path === undefined) return undefined;
  const bound = (node: Json, operator: string): number | undefined => {
    const [name, arg] = word(node) ?? [];
    const is = arg as Record<string, Json> | undefined;
    if (name !== "$is" || is?.operator !== operator) return undefined;
    const left = word(is.left);
    if (left?.[0] !== "$get" || left[1] !== "$$INDEX") return undefined;
    return typeof is.right === "number" ? is.right : undefined;
  };
  const [name, arg] = word(where) ?? [];
  const [lower, upper] =
    name === "$and" && Array.isArray(arg) && arg.length === 2
      ? [bound(arg[0], "gte"), bound(arg[1], "lt")]
      : [bound(where, "gte"), undefined];
  if (lower === undefined || (name === "$and" && upper === undefined))
    return undefined;
  return `${path}[${lower || ""}:${upper ?? ""}]`;
}

/** Return `node`, a value expression, in `xml-mapping.json`'s words. */
export function rewriteValue(node: Json): Value {
  const path = fieldPath(node);
  if (path !== undefined) return { $field: path };
  const [name, argument] = word(node) ?? [];
  const arg = argument as Record<string, Json>;
  switch (name) {
    case "$transform":
      return {
        $transform: {
          name: arg.name as string,
          value: rewriteValue(arg.value),
          ...(arg.params
            ? { params: arg.params as Record<string, unknown> }
            : {}),
        },
      };
    case "$lookup":
      return {
        $match: {
          value: rewriteValue(arg.value),
          case: arg.in as Record<string, Branch>,
          ...(arg.else === undefined
            ? {}
            : { default: rewriteBranch(arg.else) }),
        },
      };
    case "$if":
      return {
        $when: {
          condition: rewriteCondition(arg.condition),
          then: rewriteBranch(arg.then),
          ...(arg.else === undefined ? {} : { else: rewriteBranch(arg.else) }),
        },
      };
    case undefined:
      if (isScalar(node)) return { $const: node };
  }
  throw new Unwritable(`uses ${name ?? JSON.stringify(node)}`);
}

/** Return a `$when` or `$match` branch: a plain string, number, or boolean stays as is. */
function rewriteBranch(node: Json): Branch {
  return isScalar(node) ? node : rewriteValue(node);
}

/**
 * Return a condition as a record: `$is` on a field and a literal, `$exists` of a field, or
 * `$and`, `$or`, and `$not` of those. `Is<x, "in", field>` is `contains`, and `Not` of an
 * `eq` is `not_equals`.
 */
export function rewriteCondition(node: Json): Condition {
  const [name, argument] = word(node) ?? [];
  switch (name) {
    case "$and":
      return { all: (argument as Json[]).map(rewriteCondition) };
    case "$or":
      return { any: (argument as Json[]).map(rewriteCondition) };
    case "$not": {
      const inner = rewriteCondition(argument);
      return "operator" in inner && inner.operator === "equals"
        ? { field: inner.field, operator: "not_equals", value: inner.value }
        : { not: inner };
    }
    case "$exists": {
      const field = fieldPath(argument);
      if (field !== undefined) return { field, operator: "exists" };
      break;
    }
    case "$is": {
      const { left, operator, right, as } = argument as Record<string, Json>;
      if (as !== undefined) break;
      const leftField = fieldPath(left);
      const rightField = fieldPath(right);
      if (
        leftField !== undefined &&
        rightField === undefined &&
        isLiteral(right)
      ) {
        if (operator === "eq")
          return { field: leftField, operator: "equals", value: right };
        if (operator === "in" && Array.isArray(right))
          return { field: leftField, operator: "in", value: right };
      }
      if (operator === "in" && rightField !== undefined && isLiteral(left))
        return { field: rightField, operator: "contains", value: left };
      break;
    }
  }
  throw new Unwritable(
    `has a condition a record can't write: ${JSON.stringify(node)}`,
  );
}

const isScalar = (node: Json): node is string | number | boolean =>
  typeof node === "string" ||
  typeof node === "number" ||
  typeof node === "boolean";

/** Whether `node` is a literal: no `$` word anywhere inside it. */
const isLiteral = (node: Json): boolean =>
  node === null ||
  isScalar(node) ||
  (Array.isArray(node) && node.every(isLiteral));
