"use client";

import { rankWith, uiTypeIs, type LayoutProps } from "@jsonforms/core";
import { withJsonFormsLayoutProps } from "@jsonforms/react";

import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";
import { LayoutElements } from "./LayoutElements";

/** Render a vertical layout's elements one after another, with no markup of its own. */
export const UswdsVerticalLayout = ({ visible, ...props }: LayoutProps) =>
  visible ? <LayoutElements {...props} /> : null;

export const uswdsVerticalLayoutTester = rankWith(
  RANK.DEFAULT,
  uiTypeIs("VerticalLayout"),
);

export default withJsonFormsLayoutProps(UswdsVerticalLayout);
