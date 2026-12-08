"use client";

import {
  and,
  isControl,
  rankWith,
  resolveSchema,
  type ControlElement,
  type ControlProps,
  type JsonSchema,
  type Tester,
} from "@jsonforms/core";
import { withJsonFormsControlProps } from "@jsonforms/react";

import { useFieldHeadingId } from "src/components/apply-form/jsonforms/renderers/layouts/HeadingLevel";
import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";
import { renderWidget } from "src/components/apply-form/widgets/WidgetRenderers";
import { widgetComponents } from "src/components/apply-form/widgets/Widgets";
import { buildSggWidgetProps } from "./buildSggWidgetProps";
import { chooseSggWidgetType, LEGACY_PREFIX } from "./chooseSggWidgetType";
import { useSggWidgetContext } from "./SggWidgetContext";
import { useSelectChange } from "./useSelectChange";

/**
 * Render one control with the SGG widget the SGG renderer would pick for it: the widget shows
 * JSON Forms' value and reports each change to JSON Forms.
 */
export const SggWidgetControl = (props: ControlProps) => {
  const sgg = useSggWidgetContext();
  const fieldHeadingId = useFieldHeadingId();
  const print = Boolean(
    (props.config as { print?: boolean } | undefined)?.print,
  );
  const type = chooseSggWidgetType({
    uischema: props.uischema,
    fieldSchema: props.schema,
    print,
  });
  const widget = type
    ? buildSggWidgetProps({ type, control: props, sgg, fieldHeadingId })
    : undefined;
  // The select runs uncontrolled (see buildSggWidgetProps), so report its changes here.
  useSelectChange(
    widget?.type === "Select" && props.visible ? widget.props.id : undefined,
    widget?.props.onChange,
  );
  if (!props.visible || !widget) return null;
  return renderWidget(widget);
};

/** Match a control an SGG widget can render. */
const isSggWidgetControl: Tester = (uischema, schema, context) => {
  const type = chooseSggWidgetType({
    uischema: uischema as ControlElement,
    fieldSchema: resolve(
      schema,
      (uischema as ControlElement).scope,
      context.rootSchema,
    ),
  });
  return !!type && type in widgetComponents;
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

export const sggWidgetControlTester = rankWith(
  RANK.SGG_WIDGET,
  and(isControl, isSggWidgetControl),
);

/** Match a control whose layout pins it to its SGG widget (`Legacy<Name>`). */
export const legacySggWidgetControlTester = rankWith(
  RANK.OPT_IN,
  and(
    isControl,
    isSggWidgetControl,
    (uischema) =>
      typeof uischema.options?.widget === "string" &&
      uischema.options.widget.startsWith(LEGACY_PREFIX),
  ),
);

export default withJsonFormsControlProps(SggWidgetControl);
