import type { JsonSchema } from "@jsonforms/core";

/**
 * Return whether the field at a data path is required: it, and every object above it up to
 * its list entry or the form's root, is required. This matches the SGG renderer
 * (`getRequiredProperties`), so a field in an optional object is never marked required.
 *
 * JSON Forms' own `required` prop checks only the field's parent, which would mark fields in
 * optional objects required.
 */
export const isFieldRequired = (
  rootSchema: JsonSchema,
  path: string | undefined,
): boolean => {
  const segments = (path ?? "").split(".").filter(Boolean);
  if (!segments.length) return false;

  let current: JsonSchema | undefined = rootSchema;
  let required = true;
  for (const segment of segments) {
    if (!current) return false;
    if (/^\d+$/.test(segment)) {
      // A list entry starts over: its fields are required whenever the entry exists.
      required = true;
      current = Array.isArray(current.items) ? undefined : current.items;
    } else {
      required = required && Boolean(current.required?.includes(segment));
      current = current.properties?.[segment];
    }
  }
  return required;
};
