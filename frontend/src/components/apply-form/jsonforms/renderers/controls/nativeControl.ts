import {
  and,
  isControl,
  schemaMatches,
  type ControlElement,
  type JsonSchema,
  type Tester,
} from "@jsonforms/core";

/*
  What the native controls share: which controls they match, and the warnings and
  aria-describedby they render the way the SGG widgets do.
*/

const SCALAR_TYPES = new Set(["string", "number", "integer", "boolean"]);

/**
 * Match a control a native control draws. Decline in print, which stays on the SGG print
 * widget. When `options.widget` names a widget, match only the `widgets` this control claims;
 * otherwise match a field `fieldMatches` accepts.
 */
export const isNativeControl = ({
  widgets,
  fieldMatches = () => false,
}: {
  widgets: string[];
  fieldMatches?: (fieldSchema: JsonSchema) => boolean;
}): Tester =>
  and(
    isControl,
    (_uischema, _schema, context) =>
      !(context?.config as { print?: boolean } | undefined)?.print,
    (uischema, schema, context) => {
      const widget = (uischema as ControlElement).options?.widget as unknown;
      return schemaMatches((fieldSchema) => {
        if (!SCALAR_TYPES.has(fieldSchema.type as string)) return false;
        return typeof widget === "string"
          ? widgets.includes(widget)
          : fieldMatches(fieldSchema);
      })(uischema, schema, context);
    },
  );

/** Whether a field holds free text or a number: not a yes/no, enum, or attachment field. */
export const isTextField = (fieldSchema: JsonSchema): boolean =>
  fieldSchema.type !== "boolean" &&
  !fieldSchema.enum?.length &&
  fieldSchema.format !== "uuid";

/** Whether a field's text is long enough for a text area, as the SGG renderer decides. */
export const isLongText = (fieldSchema: JsonSchema): boolean =>
  typeof fieldSchema.maxLength === "number" && fieldSchema.maxLength > 255;

/** Return the warnings at the control's path, one per line in JSON Forms' `errors`. */
export const controlWarnings = (errors: string): string[] =>
  errors ? errors.split("\n") : [];

/**
 * Return the ids that describe an input: its warnings, when it has any, and the heading that
 * describes it, like its list entry's.
 */
export const describedBy = (
  id: string,
  warnings: string[],
  fieldHeadingId?: string,
): string =>
  [warnings.length ? `error-for-${id}` : undefined, fieldHeadingId]
    .filter(Boolean)
    .join(" ");
