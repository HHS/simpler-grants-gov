import type {
  EnumMember,
  ModelProperty,
  Program,
  Scalar,
  Type,
} from "@typespec/compiler";
import {
  typeTags,
  type Expression,
  type FieldExpression,
  type Population,
} from "simpler-forms";

import { listItem } from "./paths.js";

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
 * Return the API's named rule for a calculation, or undefined when there's none:
 *
 *   Sum<[a, b, …]>, Sum<Each<…>>          sum_monetary, with `fields`
 *   Subtract<a, [b, …]>                   subtract_monetary, with `fields`
 *   Multiply<[amount, percentage, 0.01]>  multiply_by_percentage, with `amount` and `percentage`
 *
 * A field on the populated answer's own model is read as `@THIS.<path>`, or as a plain path at
 * the form's root, so each copy of the model reads its own data. Any other field is read by
 * absolute path. `[*]` reads every item of a list.
 */
export function apiRule(
  population: Population,
  key: (prop: ModelProperty) => string,
): Json | undefined {
  const { expression } = population;
  const read = (e: Expression) => readPath(population, e, key);
  switch (expression.kind) {
    case "sum": {
      const fields = sumInputs(expression.values).map(read);
      return all(fields) ? { rule: "sum_monetary", fields } : undefined;
    }
    case "subtract": {
      const fields = [expression.value, ...expression.minus].map(read);
      return all(fields) ? { rule: "subtract_monetary", fields } : undefined;
    }
    case "multiply": {
      const values = expression.values;
      if (values.kind !== "list" || values.items.length !== 3) return;
      const [amount, percentage, ratio] = values.items;
      if (ratio.kind !== "literal" || ratio.value !== 0.01) return;
      const paths = [read(amount), read(percentage)];
      if (!all(paths)) return undefined;
      return {
        rule: "multiply_by_percentage",
        amount: paths[0],
        percentage: paths[1],
      };
    }
  }
  return undefined;
}

/** The inputs of a `Sum`: each entry of a tuple, or one list. */
export const sumInputs = (values: Expression): Expression[] =>
  values.kind === "list" ? values.items : [values];

/**
 * Return the path the API reads for an input: a field, or `Each` of a list with a field of
 * each item. Undefined for anything else.
 */
function readPath(
  population: Population,
  input: Expression,
  key: (prop: ModelProperty) => string,
): string | undefined {
  if (input.kind === "each") {
    const items = input.items;
    const each = input.return;
    if (items.kind !== "field" || each?.kind !== "field") return undefined;
    const list = readPath(population, items, key);
    return list && `${list}.${each.path.map(key).join(".")}`;
  }
  if (input.kind !== "field" || input.select) return undefined;
  const steps = input.path.map(
    (step) => key(step) + (listItem(step.type) ? "[*]" : ""),
  );
  const own = ownModelPath(population, input).map(key);
  const keys = input.path.map(key);
  if (own.every((k, i) => keys[i] === k) && keys.length > own.length) {
    const below = steps.slice(own.length).join(".");
    return own.length || population.list ? `@THIS.${below}` : below;
  }
  return steps.join(".");
}

/**
 * The path from `field`'s input to the model the populated answer is on: the answer's parent,
 * from the form or, in a list, from the item.
 */
function ownModelPath(
  population: Population,
  field: FieldExpression,
): ModelProperty[] {
  const parent = population.path.slice(0, -1);
  if (!population.list || field.root) return parent;
  return parent.slice(population.list.path.length);
}

const all = (paths: (string | undefined)[]): paths is string[] =>
  paths.every((p) => p !== undefined);

/** Return whether a field's type is money: a question or scalar with `@Meta.tag(money)`. */
export const isMoney = (p: Program, type: Type): boolean =>
  scalars(type).some((s) => typeTags(p, s).includes("money"));

/** Return whether a field's type is a whole number. */
export const isInteger = (p: Program, type: Type): boolean =>
  scalars(type).some((s) => p.checker.isStdType(s, "integer"));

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
