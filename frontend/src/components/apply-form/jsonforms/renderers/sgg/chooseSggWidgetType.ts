import type { ControlElement, JsonSchema } from "@jsonforms/core";
import type { RJSFSchema } from "@rjsf/utils";
import type { UiSchemaField, WidgetTypes } from "src/types/applyForm/types";
import { determineFieldType } from "src/utils/applyForm/getFieldConfig";

import { SGG_FIELD_WIDGETS } from "src/components/apply-form/jsonforms/load";

/** The prefix that pins a control to its SGG widget after a native one becomes the default. */
export const LEGACY_PREFIX = "Legacy";

/** Return the widget `options.widget` names, without any `Legacy` prefix. */
export const namedWidget = (uischema: ControlElement): string | undefined => {
  const widget = (uischema.options as { widget?: unknown } | undefined)?.widget;
  return typeof widget === "string"
    ? widget.replace(new RegExp(`^${LEGACY_PREFIX}`), "")
    : undefined;
};

/**
 * Return the SGG widget that renders a control, the way the SGG renderer picks one: the
 * widget `options.widget` names, when it's an SGG widget, or the one the field's schema
 * implies. In print, return the print widget for an editable field. Return `undefined` when
 * no SGG widget can render the control: an object, whose properties are dispatched on their
 * own, or a list of objects, which `UswdsArrayLayout` renders.
 */
export const chooseSggWidgetType = ({
  uischema,
  fieldSchema,
  print = false,
}: {
  uischema: ControlElement;
  fieldSchema: JsonSchema | undefined;
  print?: boolean;
}): WidgetTypes | undefined => {
  if (!fieldSchema || fieldSchema.properties) return undefined;
  if (isObjectList(fieldSchema)) return undefined;

  const named = namedWidget(uischema);
  const explicit =
    named && SGG_FIELD_WIDGETS.has(named) ? (named as WidgetTypes) : undefined;
  // Match addPrintWidgetToFields: print a read-only field as its disabled widget, and only
  // treat a field as an attachment when it's named.
  const readonly = (uischema.options as { readonly?: boolean } | undefined)
    ?.readonly;
  if (print && !readonly) {
    return explicit === "Attachment" || explicit === "AttachmentArray"
      ? "PrintAttachment"
      : "Print";
  }
  return (
    explicit ??
    determineFieldType({
      uiFieldObject: { type: "field" } as UiSchemaField,
      fieldSchema: fieldSchema as RJSFSchema,
    })
  );
};

const isObjectList = (schema: JsonSchema): boolean =>
  schema.type === "array" &&
  !!schema.items &&
  !Array.isArray(schema.items) &&
  !!schema.items.properties;
