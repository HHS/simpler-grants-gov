import {
  isLayout,
  type ControlElement,
  type UISchemaElement,
} from "@jsonforms/core";
import type { RJSFSchema } from "@rjsf/utils";
import type {
  SchemaField,
  UiSchemaField,
  UiSchemaFieldList,
  WidgetTypes,
} from "src/types/applyForm/types";

import {
  isObjectSchema,
  itemSchema,
  leafDefinitions,
  schemaAt,
  scopeToDefinition,
  type Definition,
} from "./schemaPointers";

/*
  Map one JSON Forms control to the SGG UI schema's field nodes.
*/

type FieldNode = UiSchemaField | UiSchemaFieldList;
type EntryField = UiSchemaFieldList["children"][number];

/** A top-level property, the only place a field list may sit. */
const ROOT_PROPERTY = /^\/properties\/([^/]+)$/;

/**
 * The SGG widgets `options.widget` may name on a field. Leave any other name off the field,
 * since the UI schema validator would reject it.
 */
export const SGG_FIELD_WIDGETS: ReadonlySet<string> = new Set<WidgetTypes>([
  "Attachment",
  "AttachmentArray",
  "Checkbox",
  "Text",
  "TextArea",
  "Radio",
  "Select",
  "MultiSelect",
  "Budget424aSectionA",
  "Budget424aSectionB",
  "Budget424aSectionC",
  "Budget424aSectionD",
  "Budget424aSectionE",
  "Budget424aSectionF",
]);

/**
 * Return the field nodes one JSON Forms control stands for.
 *
 * A control scoped to a scalar is one field. A control scoped to an object is each of the
 * object's leaves, which is how the SGG UI schema lists a composed question. A control
 * scoped to a top-level array of objects is a field list, whose fields follow the control's
 * `options.detail` when it has one and the item schema otherwise. Anything else returns no
 * nodes.
 */
export const controlToNodes = (
  control: ControlElement,
  schema: RJSFSchema,
): FieldNode[] => {
  const definition = scopeToDefinition(control.scope);
  if (!definition) return [];
  const fieldSchema = schemaAt(schema, definition);
  if (!fieldSchema) return [];

  const options = (control.options ?? {}) as {
    readonly?: boolean;
    widget?: string;
    description?: string;
  };
  // "null" is the SGG field type for a read-only field, which getFieldConfig renders disabled.
  const type = options.readonly ? "null" : "field";

  const items = itemSchema(fieldSchema);
  if (items && isObjectSchema(items)) {
    const rootProperty = ROOT_PROPERTY.exec(definition);
    if (!rootProperty) return [];
    const name = rootProperty[1];
    const itemsBase: Definition = `${definition}/items`;
    const layout = entryLayout(control);
    return [
      {
        type: "fieldList",
        name,
        label:
          (typeof control.label === "string" ? control.label : undefined) ??
          fieldSchema.title ??
          name,
        // The control's help text is about the list on this form, so it wins over the schema's.
        description: options.description ?? fieldSchema.description,
        children: layout
          ? entryFields(layout, schema, itemsBase)
          : leafDefinitions(items, itemsBase).map((childDefinition) => ({
              type,
              definition: childDefinition,
            })),
      },
    ];
  }

  if (isObjectSchema(fieldSchema)) {
    return leafDefinitions(fieldSchema, definition).map((leaf) => ({
      type,
      definition: leaf,
    }));
  }

  const widget =
    options.widget && SGG_FIELD_WIDGETS.has(options.widget)
      ? { widget: options.widget as WidgetTypes }
      : {};
  const field: UiSchemaField = { type, definition, ...widget };
  const override = labelOverride(control, fieldSchema);
  return [override ? { ...field, schema: override } : field];
};

/**
 * The control's label and help text, as the field's `schema` override, when the control
 * sets either. A layout can word a shared question for one form, and the SGG field shows
 * the override over the JSON schema's `title` and `description`.
 */
const labelOverride = (
  control: ControlElement,
  fieldSchema: RJSFSchema,
): SchemaField | undefined => {
  const label = typeof control.label === "string" ? control.label : undefined;
  const { description } = (control.options ?? {}) as { description?: unknown };
  if (label === undefined && typeof description !== "string") return undefined;
  // The override replaces the schema's title and type, so it can only carry a single type.
  if (typeof fieldSchema.type !== "string") return undefined;
  return {
    title: label ?? fieldSchema.title ?? "",
    type: fieldSchema.type,
    ...(typeof description === "string" ? { description } : {}),
  };
};

/**
 * Return a list entry's fields, in the order its `options.detail` lays them out.
 *
 * Scopes inside the detail are relative to one entry, so rebase each control beneath the
 * list's `items` and read it like any other control. Leave out a list nested inside the
 * entry, which has no field-list equivalent.
 */
export const entryFields = (
  element: UISchemaElement,
  schema: RJSFSchema,
  itemsBase: Definition,
): EntryField[] => {
  if (element.type === "Control") {
    const { scope } = element as ControlElement;
    if (!scope.startsWith("#/")) return [];
    const rebased = {
      ...(element as ControlElement),
      scope: `#${itemsBase}${scope.slice(1)}`,
    };
    return controlToNodes(rebased, schema).filter(
      (node): node is EntryField => node.type !== "fieldList",
    );
  }
  return isLayout(element)
    ? element.elements.flatMap((child) => entryFields(child, schema, itemsBase))
    : [];
};

/** Return a list control's layout for one entry, when the UI schema gives one. */
export const entryLayout = (
  control: ControlElement,
): UISchemaElement | undefined => {
  const detail = (control.options as { detail?: unknown } | undefined)?.detail;
  return detail && typeof detail === "object" && "type" in detail
    ? (detail as UISchemaElement)
    : undefined;
};
