import type {
  DecoratorArgument,
  Model,
  ModelProperty,
  Type,
} from "@typespec/compiler";

import {
  expressionJson,
  resolveExpression,
  type Expression,
  type FieldExpression,
} from "../simpler-forms.js";
import type { MappingContext, ReadScope } from "./context.js";
import { fieldPath } from "./words.js";

/** The field an element is filled from, its path, and the scope its own elements read. */
export interface Source {
  field: FieldExpression;
  /** The field's path, as `$field` writes it: `contacts.director`, `sites[0]`. */
  path: string;
  /** Where an object's own elements read their fields: below the field, or in each item. */
  scope: ReadScope;
}

/**
 * Return the field `prop`'s `@Mapping.from` fills it from in `scope`, as `mappingDocument`
 * chooses it: the first `@Mapping.from` whose expression and condition resolve. The field is
 * the expression, the value inside a `Transform` or `Lookup`, or the `then` of an `If`, whose
 * `else` gives `scope.else`. Undefined for an expression that reads no one field.
 */
export function sourceField(
  ctx: MappingContext,
  prop: ModelProperty,
  scope: ReadScope,
): Source | undefined {
  const options = {
    ...(scope.root ? { root: scope.root } : {}),
    direct: scope.from === ctx.form,
  };
  // TypeSpec lists a property's decorators bottom to top.
  const links = prop.decorators
    .filter(
      (d) =>
        d.definition?.name === "@from" &&
        d.definition.namespace.name === "Mapping",
    )
    .reverse();
  for (const link of links) {
    const [value, condition] = link.args;
    const resolved = resolveExpression(ctx.program, value, scope.from, options);
    if (!resolved.expression) continue;
    const when = condition && whenCondition(condition);
    if (
      when &&
      !resolveExpression(ctx.program, when, scope.from, options).expression
    )
      continue;
    const expression = resolved.expression;
    if (expression.kind === "if" && !expression.else) continue;
    return source(ctx, expression, scope);
  }
  return undefined;
}

/** Return the `Source` an expression fills its target from, in `scope`. */
function source(
  ctx: MappingContext,
  expression: Expression,
  scope: ReadScope,
): Source | undefined {
  const [then, otherwise] = filledFrom(expression);
  if (!then) return undefined;
  const at = (field: FieldExpression): ReadScope => {
    const shape = selectedShape(field);
    if (!shape.object) return scope;
    if (shape.array) return { from: shape.object, prefix: "", root: ctx.form };
    const path = fieldPath(
      expressionJson(field, { name: ctx.name, prefix: scope.prefix }),
    );
    return { from: shape.object, prefix: path ?? "", root: scope.root };
  };
  const path = fieldPath(
    expressionJson(then, { name: ctx.name, prefix: scope.prefix }),
  );
  return {
    field: then,
    path: path ?? "",
    scope: {
      ...at(then),
      ...(expression.kind === "if"
        ? { then: at(then), ...(otherwise ? { else: at(otherwise) } : {}) }
        : {}),
    },
  };
}

/** The field an expression fills from, and an `If`'s `else` field. */
function filledFrom(
  e: Expression,
): [FieldExpression | undefined, FieldExpression | undefined] {
  switch (e.kind) {
    case "field":
      return [e, undefined];
    case "transform":
    case "lookup":
      return [filledFrom(e.value)[0], undefined];
    case "if":
      return [
        filledFrom(e.then)[0],
        e.else ? filledFrom(e.else)[0] : undefined,
      ];
    default:
      return [undefined, undefined];
  }
}

/** The condition inside `@Mapping.from`'s `When<…>` argument. */
function whenCondition(argument: DecoratorArgument): DecoratorArgument {
  const when = argument.value as Type;
  const inner =
    when.kind === "Model" ? when.properties.get("condition")?.type : undefined;
  return inner ? { ...argument, value: inner, jsValue: inner } : argument;
}

/** What a field fills: one item of a list is a single value or object; a slice is a list. */
function selectedShape(field: FieldExpression): {
  array: boolean;
  object?: Model;
} {
  const type = field.property.type;
  const listed =
    type.kind === "Model" && type.indexer?.key.name === "integer"
      ? {
          array: true,
          object:
            type.indexer.value.kind === "Model"
              ? type.indexer.value
              : undefined,
        }
      : { array: false, object: type.kind === "Model" ? type : undefined };
  return field.select && "index" in field.select
    ? { array: false, object: listed.object }
    : listed;
}
