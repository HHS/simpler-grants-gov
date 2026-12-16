"use client";

import {
  findUISchema,
  Generate,
  isObjectControl,
  rankWith,
  type StatePropsOfControlWithDetail,
} from "@jsonforms/core";
import { JsonFormsDispatch, withJsonFormsDetailProps } from "@jsonforms/react";

import { useMemo } from "react";

import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";

/**
 * Render a control on an object as a control for each of its properties, modeled on
 * `MaterialObjectRenderer`. Use the control's `options.detail` when it has one. Otherwise
 * generate a vertical layout rather than a labeled group, so the object's fields sit inline
 * like the rest of the section instead of becoming a section of their own.
 */
export const UswdsObjectRenderer = ({
  renderers,
  cells,
  uischemas,
  schema,
  path,
  visible,
  enabled,
  uischema,
  rootSchema,
}: StatePropsOfControlWithDetail) => {
  const detailUiSchema = useMemo(
    () =>
      findUISchema(
        uischemas ?? [],
        schema,
        uischema.scope,
        path,
        () =>
          Generate.uiSchema(schema, "VerticalLayout", undefined, rootSchema),
        uischema,
        rootSchema,
      ),
    [uischemas, schema, uischema, path, rootSchema],
  );
  if (!visible) return null;

  return (
    <JsonFormsDispatch
      visible={visible}
      enabled={enabled}
      schema={schema}
      uischema={detailUiSchema}
      path={path}
      renderers={renderers}
      cells={cells}
    />
  );
};

export const uswdsObjectRendererTester = rankWith(
  RANK.DEFAULT,
  isObjectControl,
);

export default withJsonFormsDetailProps(UswdsObjectRenderer);
