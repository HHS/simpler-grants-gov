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
import { controlToNodes } from "./controlToNodes";

/*
  Convert a JSON Forms UI schema to the SGG section/field tree, which navigation, the
  warnings summary and the UI schema validator still read.
*/

/** A JSON Forms UI schema's section/field equivalent, and the controls it can't render. */
export type ConvertedUiSchema = {
  uiSchema: UiSchema;
  /** Controls no renderer can draw, which are skipped. */
  unsupportedControls: string[];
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
  unsupportedControls: findUnsupportedControls(uiSchema, schema as JsonSchema),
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
