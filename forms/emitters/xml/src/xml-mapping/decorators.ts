import type { EnumMember, ModelProperty } from "@typespec/compiler";

import { reportDiagnostic, stateKeys } from "../lib.js";
import type { Condition, Elements, Value } from "../runtime/format.js";
import {
  propMappingConditions,
  propMappingRequired,
  propMatch,
} from "../simpler-forms.js";
import { elementKey, type MappingContext, type ReadScope } from "./context.js";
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
 * `scope`. `found` is the field its `@Mapping.from` names, if any. Report a
 * `@Mapping.otherwise` without a `@Mapping.from` or a `@Mapping.when`, or one that names a
 * field outside `scope`.
 */
export function otherwiseSource(
  ctx: MappingContext,
  prop: ModelProperty,
  scope: ReadScope,
  found: MappedSource | undefined,
): MappedSource | undefined {
  const sources = (ctx.program.stateMap(stateKeys.otherwise).get(prop) ??
    []) as { mapping: EnumMember; source: ModelProperty }[];
  const source = sources.find((s) => s.mapping === ctx.mapping)?.source;
  if (!source) return undefined;
  const element = elementKey(ctx, prop);
  const missing = !found
    ? "xml-mapping-otherwise-without-from"
    : !propMappingConditions(ctx.program, prop).length
      ? "xml-mapping-otherwise-without-when"
      : undefined;
  if (missing) {
    reportDiagnostic(ctx.program, {
      code: missing,
      target: prop,
      format: { element },
    });
    return undefined;
  }
  const path = findFieldPath(scope.from, source);
  if (!path)
    reportDiagnostic(ctx.program, {
      code: "xml-mapping-otherwise-out-of-scope",
      target: prop,
      format: { element, field: source.name, scope: scope.from.name },
    });
  return path && { path };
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
 * `@Mapping.required` elements inside it would write it, empty, for an unanswered field.
 */
export function skipWhenUnanswered(
  prop: ModelProperty,
  elements: Elements,
  field: string,
): Value {
  return prop.optional && JSON.stringify(elements).includes('"$required"')
    ? { $when: { condition: { field, operator: "exists" }, then: elements } }
    : elements;
}
