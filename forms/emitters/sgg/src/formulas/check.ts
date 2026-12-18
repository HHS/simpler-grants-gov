import type { ModelProperty, Program } from "@typespec/compiler";
import type { Expression, FieldExpression, Population } from "simpler-forms";

import { stateKeys } from "../lib.js";
import { listItem, valueType } from "./paths.js";
import { isInteger, isMoney, sumInputs } from "./rules.js";

/**
 * Return why the API can't run a calculation, or undefined when it might. simpler-forms has
 * already checked its fields; this checks what the API's rules accept: money, a whole-number
 * percentage, and one amount where a rule reads one. `apiRule` checks the expression's shape.
 */
export function calculationProblem(
  p: Program,
  population: Population,
): string | undefined {
  const { expression, result } = population;
  if (population.sources.length)
    return "it reads a source outside the form, which the named rules don't";
  if (!isMoney(p, result.type)) return "the API only calculates money";
  const acrossItem = readsAcrossItem(population);
  if (acrossItem) return acrossItem;
  const throughList = (e: Expression) =>
    e.kind === "each" ||
    (e.kind === "field" && e.path.some((f) => listItem(f.type)));
  const money = (e: Expression) => {
    const field = e.kind === "each" ? e.return : e;
    if (field?.kind !== "field") return undefined;
    return isMoney(p, valueType(field.property.type))
      ? undefined
      : `${named(field.path)} isn't money`;
  };
  switch (expression.kind) {
    case "sum":
      for (const input of sumInputs(expression.values)) {
        const problem = money(input);
        if (problem) return problem;
      }
      return undefined;
    case "subtract":
      if (throughList(expression.value))
        return `${describe(expression.value)} is every item of a list, so there's no one amount to subtract from`;
      for (const input of [expression.value, ...expression.minus]) {
        const problem = money(input);
        if (problem) return problem;
      }
      return undefined;
    case "multiply": {
      if (expression.values.kind !== "list") return undefined;
      const [amount, percentage] = expression.values.items;
      if (!amount || !percentage) return undefined;
      if (throughList(amount) || throughList(percentage))
        return "a percentage reads one amount and one percentage, not every item of a list";
      const problem = money(amount);
      if (problem) return problem;
      if (
        percentage.kind === "field" &&
        !isInteger(p, valueType(percentage.property.type))
      )
        return `the percentage ${named(percentage.path)} isn't a whole number`;
      return undefined;
    }
  }
  return undefined;
}

const named = (path: ModelProperty[]) => path.map((f) => f.name).join(".");

/** An input's name in a message: its path, or its kind for anything but a field. */
const describe = (e: Expression) =>
  e.kind === "field" ? named(e.path) : e.kind;

/**
 * Return a problem when a value populated once per list item reads a field of the item
 * outside the populated answer's own model, which the API can't read: it reads `@THIS.`
 * paths below the answer's parent, and absolute paths only outside lists.
 */
function readsAcrossItem(population: Population): string | undefined {
  const { list } = population;
  if (!list) return undefined;
  const own = population.path.slice(list.path.length, -1);
  for (const field of fields(population.expression)) {
    if (field.root || field.input !== list.item) continue;
    if (
      own.every((p, i) => field.path[i]?.name === p.name) &&
      field.path.length > own.length
    )
      continue;
    return `it reads ${list.item.name} from inside a list, which the API can't read by absolute path`;
  }
  return undefined;
}

/** The fields an expression reads directly, outside `Each` and `Filter`. */
function fields(e: Expression): FieldExpression[] {
  switch (e.kind) {
    case "field":
      return [e];
    case "list":
      return e.items.flatMap(fields);
    case "sum":
    case "multiply":
      return fields(e.values);
    case "subtract":
      return [e.value, ...e.minus].flatMap(fields);
    default:
      return [];
  }
}

/** The population phase of an answer the API fills itself, if it has one. */
export function populated(
  p: Program,
  prop: ModelProperty,
): "pre" | "post" | undefined {
  if (p.stateMap(stateKeys.prePopulation).has(prop)) return "pre";
  if (p.stateMap(stateKeys.postPopulation).has(prop)) return "post";
  return undefined;
}
