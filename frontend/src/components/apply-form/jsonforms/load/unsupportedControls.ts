import {
  isLayout,
  resolveSchema,
  type ControlElement,
  type JsonSchema,
  type UISchemaElement,
} from "@jsonforms/core";

/*
  Find the controls no renderer can draw, so the server can log them before the form is shown.
*/

/**
 * Return the scope of each control that doesn't point to a property in the schema. A control
 * inside a list's `options.detail` is scoped to one entry, so report it as
 * `<list scope> -> <entry scope>`.
 */
export const findUnsupportedControls = (
  uischema: UISchemaElement,
  schema: JsonSchema,
  rootSchema: JsonSchema = schema,
): string[] => {
  if (isLayout(uischema)) {
    return uischema.elements.flatMap((element) =>
      findUnsupportedControls(element, schema, rootSchema),
    );
  }
  if (uischema.type !== "Control") return [];

  const { scope, options } = uischema as ControlElement;
  const controlSchema = resolve(schema, scope, rootSchema);
  if (!controlSchema) return [scope];

  const detail = (options as { detail?: unknown } | undefined)?.detail;
  const items = controlSchema.items;
  if (!isElement(detail) || !items || Array.isArray(items)) return [];
  return findUnsupportedControls(detail, items, rootSchema).map(
    (entryScope) => `${scope} -> ${entryScope}`,
  );
};

const resolve = (
  schema: JsonSchema,
  scope: string,
  rootSchema: JsonSchema,
): JsonSchema | undefined => {
  try {
    return resolveSchema(schema, scope, rootSchema);
  } catch {
    return undefined;
  }
};

const isElement = (value: unknown): value is UISchemaElement =>
  !!value && typeof value === "object" && "type" in value;
