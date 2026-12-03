import type { ControlProps } from "@jsonforms/core";
import type { RJSFSchema } from "@rjsf/utils";
import type {
  BroadlyDefinedWidgetValue,
  DefinitionPath,
  UiSchemaField,
  UswdsWidgetProps,
  WidgetTypes,
} from "src/types/applyForm/types";
import { addPrintWidgetToFields } from "src/utils/applyForm/applyFormUtils";
import { getFieldConfig } from "src/utils/applyForm/getFieldConfig";

import { dataPathToHtmlName } from "src/components/apply-form/jsonforms/answers";
import {
  controlToNodes,
  dataPathToDefinition,
} from "src/components/apply-form/jsonforms/load";
import { controlDescription } from "src/components/apply-form/jsonforms/renderers/controlDescription";
import { isFieldRequired } from "src/components/apply-form/jsonforms/renderers/isFieldRequired";
import type { SggWidgetContextValue } from "./SggWidgetContext";

/*
  Build an SGG widget's props from a JSON Forms control, so the widget runs controlled:
  JSON Forms holds its value, and its changes go to JSON Forms' data.
*/

type ControlState = Pick<
  ControlProps,
  | "uischema"
  | "label"
  | "description"
  | "path"
  | "data"
  | "errors"
  | "enabled"
  | "rootSchema"
  | "handleChange"
>;

export type SggWidget = {
  type: WidgetTypes;
  props: UswdsWidgetProps;
  definition?: DefinitionPath;
};

/**
 * Return the widget and props for a control. Start from `getFieldConfig`, as the SGG
 * renderer does, then replace what JSON Forms knows better: the value and its changes,
 * the warnings at the control's path, the name for the control's data path, and whether
 * it's required or enabled.
 */
export const buildSggWidgetProps = ({
  type,
  control,
  sgg,
  print = false,
  fieldHeadingId,
}: {
  type: WidgetTypes;
  control: ControlState;
  sgg: SggWidgetContextValue;
  /** Render the print view, where a list's fields use the print widgets. */
  print?: boolean;
  /** The id of the heading that describes the field, like a list entry's. */
  fieldHeadingId?: string;
}): SggWidget => {
  const { uischema, path, errors, enabled, handleChange } = control;
  const rootSchema = control.rootSchema as RJSFSchema;
  const shared = {
    formContext: sgg.formContext,
    isFormLocked: sgg.isFormLocked,
  };

  if (type === "FieldList") {
    return buildFieldList(control, sgg, shared, print);
  }

  const definition = dataPathToDefinition(path) as DefinitionPath;
  const description = controlDescription(control);
  const node = {
    type: (uischema.options as { readonly?: boolean } | undefined)?.readonly
      ? "null"
      : "field",
    definition,
    widget: type,
    // Show the control's label and help text over the schema's, so a layout can word a
    // shared question for one form.
    schema: {
      ...(control.label ? { title: control.label } : {}),
      ...(description !== undefined ? { description } : {}),
    },
  } as UiSchemaField;
  const config = getFieldConfig({
    uiFieldObject: node,
    formSchema: rootSchema,
    formData: {},
    errors: null,
    requiredField: isFieldRequired(control.rootSchema, path),
  });
  const fieldSchema = config.props.schema as RJSFSchema;
  const id = dataPathToHtmlName(path);

  return {
    type: config.type,
    definition,
    props: {
      ...(config.props as UswdsWidgetProps),
      ...shared,
      id,
      // Leave list indexes out of the key, so deleting an entry doesn't remount later entries' fields.
      key: id.replace(/\[\d+\]/g, ""),
      value: control.data as BroadlyDefinedWidgetValue,
      // Run the widget controlled. Leave the radio buttons uncontrolled: they report each
      // change anyway, and controlled they render without the value the save action reads.
      // Leave the select uncontrolled too: React 19 resets the page's form after each save,
      // which puts a controlled select on its first option. SggWidgetControl reports its changes.
      updateOnInput: config.type !== "Radio" && config.type !== "Select",
      onChange: (value: unknown) =>
        handleChange(path, toSchemaValue(fieldSchema, value)),
      rawErrors: errors ? errors.split("\n") : [],
      disabled: Boolean(config.props.disabled) || !enabled,
      ...(fieldHeadingId ? { additionalDescribedById: fieldHeadingId } : {}),
    },
  };
};

/**
 * Return a widget's value as the type its schema gives, as the save action reads it from
 * the form (`parseValue`): an empty answer is no answer, and a number or boolean field holds
 * a number or boolean rather than the input's text.
 */
export const toSchemaValue = (schema: RJSFSchema, value: unknown): unknown => {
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

/**
 * Return the SGG field list for a top-level list of objects. The field list keeps its own
 * entries and names their inputs for the save action, so JSON Forms only places it.
 */
const buildFieldList = (
  { uischema, path, enabled, rootSchema }: ControlState,
  sgg: SggWidgetContextValue,
  shared: Pick<UswdsWidgetProps, "formContext" | "isFormLocked">,
  print: boolean,
): SggWidget => {
  const nodes = controlToNodes(
    { ...uischema, scope: `#${dataPathToDefinition(path)}` },
    rootSchema as RJSFSchema,
  );
  const [node] = (print ? addPrintWidgetToFields(nodes) : nodes).filter(
    (listNode) => listNode.type === "fieldList",
  );
  if (!node) throw new Error(`Can't render the list at ${path}`);
  const config = getFieldConfig({
    uiFieldObject: node,
    formSchema: rootSchema as RJSFSchema,
    formData: sgg.formContext.rootFormData ?? {},
    errors: sgg.warnings,
    requiredField: false,
  });
  return {
    type: config.type,
    props: {
      ...(config.props as UswdsWidgetProps),
      ...shared,
      ...(enabled ? {} : { disabled: true }),
    },
  };
};
