import type { ModelProperty } from "@typespec/compiler";

import type { Condition, Elements, Value } from "../runtime/format.js";
import {
  propMappingConditions,
  propMappingOtherwiseLinks,
  propMappingRequired,
  propMatch,
} from "../simpler-forms.js";
import { type MappingContext, type ReadScope } from "./context.js";
import {
  fieldReference,
  findFieldPath,
  findMappedSource,
  type MappedSource,
} from "./fields.js";

/** Map simpler-forms' `Operator` members to the operator names `$when` uses. */
const OPERATOR_NAMES = {
  equals: "equals",
  notEquals: "not_equals",
  in: "in",
  contains: "contains",
  exists: "exists",
} as const;

/**
 * Apply `prop`'s mapping decorators to the `value` it writes. Apply them from the inside
 * out: `@Mapping.match` looks the value up, `@Mapping.when` writes it only while its
 * conditions are true (and `otherwise` while they aren't), and `@Mapping.required` writes the
 * element empty when there's no value. `scope` is where the fields these decorators name are
 * read. `otherwise` is the value from `prop`'s `@Mapping.otherwise` source, if it has one.
 */
export function applyMappingDecorators(
  ctx: MappingContext,
  prop: ModelProperty,
  value: Value,
  scope: ReadScope,
  otherwise?: Value,
): Value {
  let out = matchValue(ctx, prop, value, scope);
  const conditions = whenConditions(ctx, prop, scope);
  if (conditions.length)
    out = {
      $when: {
        condition:
          conditions.length === 1 ? conditions[0] : { all: conditions },
        then: out,
        ...(otherwise === undefined
          ? {}
          : { else: matchValue(ctx, prop, otherwise, scope) }),
      },
    };
  if (propMappingRequired(ctx.program, prop)) out = { $required: out };
  return out;
}

/**
 * Find the field `prop`'s `@Mapping.otherwise` names for the mapping being built, in
 * `scope`, and the items `Item` or `Slice` selects from it. Try each field it names in order,
 * since an element shared by several forms names one field per form. `found` is the field
 * its `@Mapping.from` names, if any. simpler-forms reports a `@Mapping.otherwise` with no
 * field in `scope`, or one that isn't the same kind of field as `found`.
 */
export function otherwiseSource(
  ctx: MappingContext,
  prop: ModelProperty,
  scope: ReadScope,
  found: MappedSource | undefined,
): MappedSource | undefined {
  const links = propMappingOtherwiseLinks(ctx.program, prop, ctx.mapping);
  if (
    !links.length ||
    !found ||
    !propMappingConditions(ctx.program, prop).length
  )
    return undefined;
  for (const link of links) {
    const path = findFieldPath(scope.from, link.source);
    if (path) return { path, ...(link.select ? { select: link.select } : {}) };
  }
  return undefined;
}

/**
 * Wrap `value` in a `$match` when `prop` has `@Mapping.match`. A default that names the
 * element's own source field reuses `value`, so the lookup falls back to the answer itself.
 */
function matchValue(
  ctx: MappingContext,
  prop: ModelProperty,
  value: Value,
  scope: ReadScope,
): Value {
  const match = propMatch(ctx.program, prop);
  if (!match) return value;
  const fallback = match.default;
  if (fallback === undefined) return { $match: { value, case: match.cases } };
  const ownSource = findMappedSource(
    ctx.program,
    prop,
    ctx.mapping,
    scope.from,
  )?.path.at(-1);
  const defaultValue =
    "value" in fallback
      ? fallback.value
      : ownSource === fallback.field
        ? value
        : fieldReference(ctx, prop, fallback.field, undefined, scope);
  return { $match: { value, case: match.cases, default: defaultValue } };
}

/** Return the `$when` conditions from `prop`'s `@Mapping.when` decorators. */
function whenConditions(
  ctx: MappingContext,
  prop: ModelProperty,
  scope: ReadScope,
): Condition[] {
  return propMappingConditions(ctx.program, prop).map((condition) => {
    const field = fieldReference(
      ctx,
      prop,
      condition.source,
      condition.select,
      scope,
    ).$field;
    const operator = OPERATOR_NAMES[condition.operator];
    return (
      condition.value === undefined
        ? { field, operator }
        : { field, operator, value: condition.value }
    ) as Condition;
  });
}

/**
 * Write an optional element only when its source `field` is answered. Without this, the
 * `@Mapping.required` and fixed elements inside it would write it for an unanswered field.
 */
export function skipWhenUnanswered(
  prop: ModelProperty,
  elements: Elements,
  field: string,
): Value {
  return prop.optional && /"\$(required|const)"/.test(JSON.stringify(elements))
    ? { $when: { condition: { field, operator: "exists" }, then: elements } }
    : elements;
}
