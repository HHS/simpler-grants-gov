import type { EnumMember, Program, Scalar, Type } from "@typespec/compiler";
import { typeTags, type Population } from "simpler-forms";

export type Json = Record<string, unknown>;

/** The rule key for each `@Populate.stages` member, by name. */
const STAGE_RULES: Record<string, string> = {
  pre: "gg_pre_population",
  post: "gg_post_population",
};

/** Return the rule key for a stage, or undefined for a stage the API doesn't run. */
export const stageRule = (stage: EnumMember): string | undefined =>
  STAGE_RULES[stage.name];

/**
 * Return the API's `expression` rule for a calculation:
 *
 *   { "rule": "expression", "result": "money", "expression": { "$sum": [...] } }
 *
 * Paths in a list item are read from the item, and `$$INPUT.` paths from the whole form, so
 * each copy of a model reads its own data. `result` sets how the API writes the number.
 */
export function expressionRule(p: Program, population: Population): Json {
  const result = resultType(p, population.property.type);
  return {
    rule: "expression",
    ...(result ? { result } : {}),
    expression: population.json,
  };
}

/**
 * Return how the API writes a calculated answer of this type: `money` for a two-place
 * string, `integer`, or `number`. Undefined for any other type, which the API writes as is.
 */
function resultType(p: Program, type: Type): string | undefined {
  const chain = scalars(type);
  if (chain.some((s) => typeTags(p, s).includes("money"))) return "money";
  if (chain.some((s) => p.checker.isStdType(s, "integer"))) return "integer";
  if (chain.some((s) => p.checker.isStdType(s, "numeric"))) return "number";
  return undefined;
}

/** A scalar and every scalar it extends. */
function scalars(type: Type): Scalar[] {
  const out: Scalar[] = [];
  for (
    let s: Scalar | undefined = type.kind === "Scalar" ? type : undefined;
    s;
    s = s.baseScalar
  )
    out.push(s);
  return out;
}
