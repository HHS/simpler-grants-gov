import { COLLAPSIBLE_FIELD_LIST, widgetOf } from "@/lib/collapsible";
import {
  and,
  isControl,
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
} from "@jsonforms/core";
import {
  withJsonFormsControlProps,
  withJsonFormsLayoutProps,
} from "@jsonforms/react";
import { RANK } from "@sgg/frontend/components/apply-form/jsonforms";

import { CollapsibleListControl } from "./collapsible/CollapsibleFieldList";
import FormSection from "./sections/FormSection";

/**
 * The form library's renderers, ranked above the frontend's defaults. Every group is a flat section whose
 * heading is sized to its depth and named in the breadcrumb. A list opts into the collapsible
 * list with `@UI.widget(Rendering.Widget.CollapsibleFieldList)`; without it the stock FieldList
 * draws it.
 */
export const previewRenderers: JsonFormsRendererRegistryEntry[] = [
  {
    tester: rankWith(RANK.OPT_IN, uiTypeIs("Group")),
    renderer: withJsonFormsLayoutProps(FormSection),
  },
  {
    tester: rankWith(
      RANK.OPT_IN,
      and(
        isControl,
        (uischema) => widgetOf(uischema) === COLLAPSIBLE_FIELD_LIST,
      ),
    ),
    renderer: withJsonFormsControlProps(CollapsibleListControl),
  },
];
