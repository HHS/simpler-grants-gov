import {
  isLayout,
  type ControlElement,
  type GroupLayout,
  type JsonSchema,
  type UISchemaElement,
} from "@jsonforms/core";
import type { RJSFSchema } from "@rjsf/utils";
import type { UiSchema, UiSchemaNode } from "src/types/applyForm/types";

import { sectionName } from "src/components/apply-form/jsonforms/load/formOutline";
import { findUnsupportedControls } from "src/components/apply-form/jsonforms/load/unsupportedControls";
import { controlToNodes, entryFields, entryLayout } from "./controlToNodes";
import { scopeToDefinition, type Definition } from "./schemaPointers";

/*
  Convert a JSON Forms UI schema to the SGG section/field tree, which navigation, the
  warnings summary and the UI schema validator still read.
*/

/** A JSON Forms UI schema's section/field equivalent, and what the form can't render. */
export type ConvertedUiSchema = {
  uiSchema: UiSchema;
  /** Controls no renderer can draw, which are skipped. */
  unsupportedControls: string[];
  /** Rules on fields inside a list, which the SGG field list doesn't apply. */
  ignoredListRules: string[];
};

/**
 * Convert a JSON Forms UI schema to the section/field tree, and list the controls the form
 * can't render, so the caller can log them.
 */
export const convertJsonFormsUiSchema = (
  uiSchema: UISchemaElement,
  schema: RJSFSchema,
): ConvertedUiSchema => ({
  uiSchema: toSggUiSchema(uiSchema, schema),
  unsupportedControls: Array.from(
    new Set([
      ...findUnsupportedControls(uiSchema, schema as JsonSchema),
      ...findSggUnsupportedControls(uiSchema, schema),
    ]),
  ),
  ignoredListRules: findIgnoredListRules(uiSchema),
});

/**
 * Return the section/field tree for a JSON Forms UI schema. The root layout is the form
 * itself, whose title the page already shows, so its elements become the top level.
 */
const toSggUiSchema = (
  uiSchema: UISchemaElement,
  schema: RJSFSchema,
): UiSchema =>
  isLayout(uiSchema)
    ? uiSchema.elements.flatMap((element) => convertElement(element, schema))
    : convertElement(uiSchema, schema);

const convertElement = (
  element: UISchemaElement,
  schema: RJSFSchema,
): UiSchemaNode[] => {
  if (element.type === "Control") {
    return controlToNodes(element as ControlElement, schema);
  }
  if (!isLayout(element)) return [];

  const children = element.elements.flatMap((child) =>
    convertElement(child, schema),
  );
  const label =
    element.type === "Group" ? (element as GroupLayout).label : undefined;
  return label
    ? [{ type: "section", name: sectionName(label), label, children }]
    : children;
};

/**
 * Return the controls the SGG widgets can't render: a list anywhere but the top of the form,
 * and a list inside a list's entry, reported as `<list scope> -> <entry scope>`.
 */
const findSggUnsupportedControls = (
  uiSchema: UISchemaElement,
  schema: RJSFSchema,
): string[] => {
  if (uiSchema.type === "Control") {
    const control = uiSchema as ControlElement;
    if (!controlToNodes(control, schema).length) return [control.scope];
    const layout = entryLayout(control);
    const definition = scopeToDefinition(control.scope);
    return layout && definition
      ? droppedEntryScopes(layout, schema, `${definition}/items`).map(
          (scope) => `${control.scope} -> ${scope}`,
        )
      : [];
  }
  return isLayout(uiSchema)
    ? uiSchema.elements.flatMap((element) =>
        findSggUnsupportedControls(element, schema),
      )
    : [];
};

const droppedEntryScopes = (
  element: UISchemaElement,
  schema: RJSFSchema,
  itemsBase: Definition,
): string[] => {
  if (element.type === "Control") {
    return entryFields(element, schema, itemsBase).length
      ? []
      : [(element as ControlElement).scope];
  }
  return isLayout(element)
    ? element.elements.flatMap((child) =>
        droppedEntryScopes(child, schema, itemsBase),
      )
    : [];
};

/**
 * Return the rules on fields inside a list, which the SGG field list renders without
 * applying, as `<list scope> -> <field scope>`.
 */
const findIgnoredListRules = (uiSchema: UISchemaElement): string[] => {
  const ruled = (element: UISchemaElement): string[] => [
    ...(element.rule && element.type === "Control"
      ? [(element as ControlElement).scope]
      : []),
    ...(isLayout(element) ? element.elements.flatMap(ruled) : []),
  ];
  if (uiSchema.type === "Control") {
    const control = uiSchema as ControlElement;
    const layout = entryLayout(control);
    return layout
      ? ruled(layout).map((scope) => `${control.scope} -> ${scope}`)
      : [];
  }
  return isLayout(uiSchema)
    ? uiSchema.elements.flatMap(findIgnoredListRules)
    : [];
};
