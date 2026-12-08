import type { JsonSchema } from "@jsonforms/core";

/**
 * Return a control's value as the type its schema gives, as the save action reads it from
 * the form (`parseValue`): an empty answer is no answer, and a number or boolean field holds
 * a number or boolean rather than the input's text.
 */
export const toSchemaValue = (
  schema: Pick<JsonSchema, "type">,
  value: unknown,
): unknown => {
  if (value === "" || value === null || value === undefined) return undefined;
  if (typeof value !== "string") return value;
  if (
    (schema.type === "number" || schema.type === "integer") &&
    !isNaN(Number(value))
  ) {
    return Number(value);
  }
  if (schema.type === "boolean" && (value === "true" || value === "false")) {
    return value === "true";
  }
  return value;
};
