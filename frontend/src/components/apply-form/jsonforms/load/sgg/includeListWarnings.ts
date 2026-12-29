import {
  isLayout,
  type ControlElement,
  type UISchemaElement,
} from "@jsonforms/core";
import type { RJSFSchema } from "@rjsf/utils";
import type {
  FormattedFormValidationWarning,
  FormValidationWarning,
} from "src/types/applyForm/types";
import { formatValidationWarning } from "src/utils/applyForm/applyFormUtils";

import { dataPathToHtmlName } from "src/components/apply-form/jsonforms/answers";
import { dataPathToDefinition, schemaAt } from "./schemaPointers";

// A list can specify a layout for each entry. Without one, the renderer
// generates controls for all its properties.
const hasControl = (ui: UISchemaElement, definition: string): boolean => {
  if (isLayout(ui))
    return ui.elements.some((child) => hasControl(child, definition));
  if (ui.type !== "Control") return false;
  const { scope, options } = ui as ControlElement;
  const pointer = "#" + definition;
  if (pointer === scope || pointer === scope + "/items") return true;
  if (!pointer.startsWith(scope + "/items/")) return false;
  const detail = options?.detail as UISchemaElement | undefined;
  return (
    !detail?.type ||
    hasControl(detail, pointer.slice(scope.length + "/items".length))
  );
};

// The SGG field tree only describes top-level lists of objects. For other
// list entries, use the indexed path the API supplied to find the control.
export function includeListWarnings(
  formatted: FormattedFormValidationWarning[],
  warnings: FormValidationWarning[],
  schema: RJSFSchema,
  ui: UISchemaElement,
): FormattedFormValidationWarning[] {
  const missing = warnings.flatMap((warning) => {
    const { field, message } = warning;
    if (
      !/\[\d+\]/.test(field) ||
      formatted.some((w) => w.field === field && w.message === message)
    )
      return [];
    const path = field.replace(/^\$\./, "").replace(/\[(\d+)\]/g, ".$1");
    const definition = dataPathToDefinition(path);
    const item = schemaAt(schema, definition);
    if (!item || !hasControl(ui, definition)) return [];

    const primitive = definition.endsWith("/items");
    // Multi-select and attachment widgets have no per-entry input.
    if (primitive && (item.enum || item.format === "uuid" || item.properties))
      return [];
    const list = primitive
      ? schemaAt(schema, definition.slice(0, -"/items".length))
      : undefined;
    const title = item.title || list?.title || "This field";
    const name =
      path
        .replace(/\.\d+$/, "")
        .split(".")
        .at(-1) ?? "";
    const text = formatValidationWarning(name, message, { title });
    return [
      {
        ...warning,
        definition,
        htmlField: dataPathToHtmlName(path),
        formatted:
          warning.type === "pattern"
            ? `${title} is in the wrong format.`
            : text.includes(title)
              ? text
              : `${title}: ${text}`,
      },
    ];
  });
  return formatted.concat(missing);
}
