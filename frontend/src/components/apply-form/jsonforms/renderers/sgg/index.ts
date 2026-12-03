"use client";

import type { JsonFormsRendererRegistryEntry } from "@jsonforms/core";

import SggGroupLayout, { sggGroupLayoutTester } from "./SggGroupLayout";
import SggWidgetControl, {
  legacySggWidgetControlTester,
  sggWidgetControlTester,
} from "./SggWidgetControl";

/**
 * The renderers that draw a control with an SGG widget, ranked below the native renderers
 * so each native renderer replaces them as it becomes the default.
 *
 * @deprecated Delete once every control in every JSON Forms form has a native renderer.
 */
export const sggRenderers: JsonFormsRendererRegistryEntry[] = [
  { tester: sggWidgetControlTester, renderer: SggWidgetControl },
  { tester: legacySggWidgetControlTester, renderer: SggWidgetControl },
  { tester: sggGroupLayoutTester, renderer: SggGroupLayout },
];

export {
  SggWidgetContext,
  useSggWidgetContext,
  type SggFormContext,
  type SggWidgetContextValue,
} from "./SggWidgetContext";
