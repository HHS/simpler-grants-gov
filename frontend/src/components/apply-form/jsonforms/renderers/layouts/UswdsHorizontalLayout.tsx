"use client";

import { rankWith, uiTypeIs, type LayoutProps } from "@jsonforms/core";
import { withJsonFormsLayoutProps } from "@jsonforms/react";

import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";
import { LayoutElements } from "./LayoutElements";

/**
 * Render a horizontal layout's elements one after another. The apply form is one column, so
 * a horizontal layout stacks like a vertical one, as it does in the SGG renderer.
 */
export const UswdsHorizontalLayout = ({ visible, ...props }: LayoutProps) =>
  visible ? <LayoutElements {...props} /> : null;

export const uswdsHorizontalLayoutTester = rankWith(
  RANK.DEFAULT,
  uiTypeIs("HorizontalLayout"),
);

export default withJsonFormsLayoutProps(UswdsHorizontalLayout);
