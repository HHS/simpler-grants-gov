"use client";

import {
  rankWith,
  uiTypeIs,
  type GroupLayout,
  type LayoutProps,
} from "@jsonforms/core";
import { useJsonForms, withJsonFormsLayoutProps } from "@jsonforms/react";

import { sectionName } from "src/components/apply-form/jsonforms/load";
import { LayoutElements } from "src/components/apply-form/jsonforms/renderers/layouts/LayoutElements";
import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";
import { wrapSection } from "src/components/apply-form/widgets/WidgetRenderers";

/**
 * Render a labeled group as a form section with the SGG fieldset widget. The root layout is
 * the form itself, whose title the page already shows, so render it and unlabeled groups as
 * their elements alone.
 */
export const SggGroupLayout = ({ visible, ...props }: LayoutProps) => {
  const rootUiSchema = useJsonForms().core?.uischema;
  if (!visible) return null;

  const children = <LayoutElements {...props} />;
  const { label, options } = props.uischema as GroupLayout;
  if (props.uischema === rootUiSchema || !label) return children;
  return wrapSection({
    label,
    fieldName: sectionName(label),
    sectionFields: children,
    description: options?.description as string | undefined,
  });
};

export const sggGroupLayoutTester = rankWith(
  RANK.SGG_WIDGET,
  uiTypeIs("Group"),
);

export default withJsonFormsLayoutProps(SggGroupLayout);
