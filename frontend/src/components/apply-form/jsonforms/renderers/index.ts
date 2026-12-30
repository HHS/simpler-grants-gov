"use client";

import type { JsonFormsRendererRegistryEntry } from "@jsonforms/core";

import UswdsUnknownRenderer, {
  uswdsUnknownRendererTester,
} from "./additional/UswdsUnknownRenderer";
import UswdsObjectRenderer, {
  uswdsObjectRendererTester,
} from "./complex/UswdsObjectRenderer";
import UswdsCheckboxControl, {
  uswdsCheckboxControlTester,
} from "./controls/UswdsCheckboxControl";
import UswdsCheckboxGroupControl, {
  uswdsCheckboxGroupControlTester,
} from "./controls/UswdsCheckboxGroupControl";
import UswdsSelectControl, {
  uswdsSelectControlTester,
} from "./controls/UswdsSelectControl";
import UswdsTextAreaControl, {
  uswdsTextAreaControlTester,
} from "./controls/UswdsTextAreaControl";
import UswdsTextControl, {
  uswdsTextControlTester,
} from "./controls/UswdsTextControl";
import UswdsArrayLayout, {
  uswdsArrayLayoutTester,
} from "./layouts/UswdsArrayLayout";
import UswdsGroupLayout, {
  uswdsGroupLayoutTester,
} from "./layouts/UswdsGroupLayout";
import UswdsHorizontalLayout, {
  uswdsHorizontalLayoutTester,
} from "./layouts/UswdsHorizontalLayout";
import UswdsVerticalLayout, {
  uswdsVerticalLayoutTester,
} from "./layouts/UswdsVerticalLayout";
import { sggRenderers } from "./sgg";

/*
  Renderers: the components that draw a JSON Forms form, organized like
  @jsonforms/material-renderers (layouts/, complex/, controls/, additional/).
*/

export { RANK } from "./rank";
export { FormPage, useFormPage, type FormPageValue } from "./FormPage";
export { isFieldRequired } from "./isFieldRequired";
export {
  FORM_HEADING_LEVEL,
  Heading,
  HeadingLevel,
  useFieldHeadingId,
  useHeadingLevel,
} from "./layouts/HeadingLevel";
export { MarkdownDescription } from "./layouts/MarkdownDescription";

/** Our USWDS renderer set. */
export const uswdsRenderers: JsonFormsRendererRegistryEntry[] = [
  { tester: uswdsVerticalLayoutTester, renderer: UswdsVerticalLayout },
  { tester: uswdsHorizontalLayoutTester, renderer: UswdsHorizontalLayout },
  { tester: uswdsGroupLayoutTester, renderer: UswdsGroupLayout },
  { tester: uswdsArrayLayoutTester, renderer: UswdsArrayLayout },
  { tester: uswdsObjectRendererTester, renderer: UswdsObjectRenderer },
  { tester: uswdsCheckboxControlTester, renderer: UswdsCheckboxControl },
  {
    tester: uswdsCheckboxGroupControlTester,
    renderer: UswdsCheckboxGroupControl,
  },
  { tester: uswdsTextControlTester, renderer: UswdsTextControl },
  { tester: uswdsTextAreaControlTester, renderer: UswdsTextAreaControl },
  { tester: uswdsSelectControlTester, renderer: UswdsSelectControl },
  { tester: uswdsUnknownRendererTester, renderer: UswdsUnknownRenderer },
];

/*
  Deprecated: SGG widgets, for the controls that don't have a native renderer yet. Delete
  with renderers/sgg/ once renderers/index.test.ts shows no control resolving to one.
*/

export {
  sggRenderers,
  SggWidgetContext,
  type SggFormContext,
  type SggWidgetContextValue,
  useSggWidgetContext,
} from "./sgg";

/** The renderers every JSON Forms form uses unless it passes its own. */
export const defaultRenderers: JsonFormsRendererRegistryEntry[] = [
  ...uswdsRenderers,
  ...sggRenderers,
];
