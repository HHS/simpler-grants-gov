"use client";

import type { Layout, LayoutProps } from "@jsonforms/core";
import { JsonFormsDispatch } from "@jsonforms/react";

/** Render a layout's elements in order, at the layout's data path. */
export const LayoutElements = ({
  uischema,
  schema,
  path,
  enabled,
  renderers,
  cells,
}: Omit<LayoutProps, "visible">) => (
  <>
    {(uischema as Layout).elements.map((element, index) => (
      <JsonFormsDispatch
        key={`${path}-${index}`}
        uischema={element}
        schema={schema}
        path={path}
        enabled={enabled}
        renderers={renderers}
        cells={cells}
      />
    ))}
  </>
);
