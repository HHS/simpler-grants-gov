import {
  isControl,
  rankWith,
  type ControlElement,
  type JsonSchema,
  type TesterContext,
} from "@jsonforms/core";
import type { RJSFSchema } from "@rjsf/utils";
import { render, waitFor } from "@testing-library/react";
import type { UiSchemaField } from "src/types/applyForm/types";
import { shapeFormData } from "src/utils/applyForm/applyFormUtils";

import type { ComponentType } from "react";

import { FormFields } from "src/components/apply-form/FormFields";
import {
  JsonFormsFields,
  uswdsRenderers,
} from "src/components/apply-form/jsonforms";

/*
  Parity checks the native control tests share: draw one field with the SGG renderer and
  with a native control, then compare their markup, what they submit, and what they save.
*/

/** One field, drawn the same way by both renderers. */
export type Field = {
  /** The field's schema. */
  schema: JsonSchema;
  /** The saved answer. */
  data?: unknown;
  /** A label from the layout, in place of the schema's title. */
  label?: string;
  /** Help text from the layout, in place of the schema's description. */
  description?: string;
  required?: boolean;
  /** An API warning on the field. */
  warning?: string;
  disabled?: boolean;
  /** The widget the layout names, for both renderers. */
  widget?: string;
};

const formSchema = ({ schema, required }: Field) =>
  ({
    type: "object",
    ...(required ? { required: ["field"] } : {}),
    properties: { field: schema },
  }) as JsonSchema;

const formData = ({ data }: Field) =>
  data === undefined ? {} : { field: data };

/** Draw the field with the SGG renderer, inside a form. */
export const renderSgg = (field: Field) =>
  render(
    <form>
      <FormFields
        errors={
          field.warning
            ? [
                {
                  field: "$.field",
                  message: field.warning,
                  formatted: field.warning,
                  definition: "/properties/field",
                  type: "",
                  value: null,
                },
              ]
            : null
        }
        formData={formData(field)}
        schema={formSchema(field) as RJSFSchema}
        uiSchema={[
          {
            type: field.disabled ? "null" : "field",
            definition: "/properties/field",
            ...(field.label || field.description
              ? {
                  schema: {
                    ...(field.label ? { title: field.label } : {}),
                    ...(field.description
                      ? { description: field.description }
                      : {}),
                  },
                }
              : {}),
            ...(field.widget ? { widget: field.widget } : {}),
          } as UiSchemaField,
        ]}
      />
    </form>,
  );

/** Draw the field with `control`, inside a form. */
export const renderNative = (
  control: ComponentType,
  field: Field,
  onChange?: (state: { data: unknown }) => void,
) =>
  render(
    <form>
      <JsonFormsFields
        schema={formSchema(field)}
        uischema={{
          type: "VerticalLayout",
          elements: [
            {
              type: "Control",
              scope: "#/properties/field",
              ...(field.label ? { label: field.label } : {}),
              options: {
                ...(field.widget ? { widget: field.widget } : {}),
                ...(field.disabled ? { readonly: true } : {}),
                ...(field.description
                  ? { description: field.description }
                  : {}),
              },
            },
          ],
        }}
        data={formData(field)}
        warnings={
          field.warning ? [{ field: "$.field", message: field.warning }] : []
        }
        renderers={[
          ...uswdsRenderers,
          { tester: rankWith(100, isControl), renderer: control },
        ]}
        onChange={onChange}
      />
    </form>,
  );

/**
 * Return a form's markup. Controlled inputs keep their value as a DOM property rather than an
 * attribute: an empty input gets value="", and a select marks its option selected without the
 * attribute. Both submit the same answer, so leave them out. Also leave out the empty
 * `options` attribute the SGG select leaks from its turned-off ComboBox.
 */
export const markup = ({ container }: { container: HTMLElement }): string =>
  container.innerHTML
    .replace(/(<input[^>]*) value=""/g, "$1")
    .replaceAll(' selected=""', "")
    .replaceAll(' options=""', "");

/** Return what a drawn form submits. */
export const submitted = ({ container }: { container: HTMLElement }) =>
  Array.from(new FormData(container.querySelector("form") ?? undefined));

/** Return the answer the save action reads from a drawn form. */
export const saved = (
  field: Field,
  { container }: { container: HTMLElement },
) =>
  shapeFormData<{ field?: unknown }>(
    new FormData(container.querySelector("form") ?? undefined),
    formSchema(field) as RJSFSchema,
  ).field;

/**
 * Change the field's answer in the native control, then return the value the control gave
 * JSON Forms and the value the save action reads from the same form.
 */
export const changeAndSave = async (
  control: ComponentType,
  field: Field,
  change: () => void,
): Promise<{ emitted: unknown; saved: unknown }> => {
  const onChange = jest.fn<void, [{ data: unknown }]>();
  const drawn = renderNative(control, field, onChange);

  change();

  // JSON Forms debounces onChange.
  await waitFor(() => expect(onChange).toHaveBeenCalled());
  const [[{ data }]] = onChange.mock.calls.slice(-1);
  return {
    emitted: (data as { field?: unknown }).field,
    saved: shapeFormData<{ field?: unknown }>(
      new FormData(drawn.container.querySelector("form") ?? undefined),
      formSchema(field) as RJSFSchema,
    ).field,
  };
};
/** Return the rank a tester gives a control on a field. */
export const rankFor = (
  tester: (
    uischema: ControlElement,
    schema: JsonSchema,
    context: TesterContext,
  ) => number,
  fieldSchema: JsonSchema,
  { widget, print = false }: { widget?: string; print?: boolean } = {},
): number => {
  const rootSchema = formSchema({ schema: fieldSchema });
  return tester(
    {
      type: "Control",
      scope: "#/properties/field",
      ...(widget ? { options: { widget } } : {}),
    },
    rootSchema,
    { rootSchema, config: { print } },
  );
};
