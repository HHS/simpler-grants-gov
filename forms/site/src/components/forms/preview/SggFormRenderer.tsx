import type { JsonSchema } from "@jsonforms/core";
import type { RJSFSchema } from "@rjsf/utils";
import {
  convertJsonFormsUiSchema,
  defaultRenderers,
  expandMissingSections,
  HeadingLevel,
  JsonFormsFields,
} from "@sgg/frontend/components/apply-form/jsonforms";
import {
  buildWarningTree,
  processFormSchema,
  shapeFormData,
} from "@sgg/frontend/utils/applyForm/applyFormUtils";
import { useEffect, useMemo, useRef } from "react";

import {
  createAjv,
  toValidationWarnings,
  uniqueWarnings,
} from "../../../lib/validation";
import { PreviewWarnings } from "./PreviewWarnings";
import { previewRenderers } from "./renderers";
import type { FormRendererProps } from "./types";

/**
 * The SGG apply form's own widgets, laid out by JSON Forms the way the frontend's JSON Forms
 * renderer does it.
 *
 * Like the apply form's save, the answers are read from the native `<form>`'s FormData, which
 * also holds the collapsible list's entries. So the form is remounted only when the data
 * changes from outside (loading the sample, clearing, checking for errors); typing, and
 * adding or deleting a list entry, just reports the shaped data back up.
 */
export const SggFormRenderer = ({
  schema,
  uischema,
  data,
  showErrors,
  onChange,
}: FormRendererProps) => {
  const formSchema = useMemo(
    () => processFormSchema(schema as RJSFSchema).formSchema as RJSFSchema,
    [schema],
  );
  const sggUiSchema = useMemo(
    () => convertJsonFormsUiSchema(uischema, formSchema).uiSchema,
    [uischema, formSchema],
  );
  const validate = useMemo(() => createAjv().compile(schema), [schema]);

  // Ajv stands in for the API's validator; the frontend attaches and words the warnings.
  const warningsFor = (next: unknown) => {
    validate(next);
    return uniqueWarnings(
      buildWarningTree(
        sggUiSchema,
        null,
        expandMissingSections(
          toValidationWarnings(validate.errors ?? []),
          schema as RJSFSchema,
          next as object,
        ),
        formSchema,
        { formData: next as object },
      ),
    );
  };

  // The data this form last reported; anything else arriving as `data` came from outside.
  const reported = useRef<unknown>(data);
  const generation = useRef(0);
  if (data !== reported.current) {
    reported.current = data;
    generation.current += 1;
  }

  // Warnings are shown the way the apply form shows them after a save: computed once from
  // the data at the time, then left alone while the applicant edits.
  const errors = useMemo(
    () => (showErrors ? warningsFor(data) : null),
    [showErrors, generation.current, sggUiSchema, formSchema],
  );

  const report = (next: unknown) =>
    onChange(
      next,
      warningsFor(next).map((warning) => warning.formatted ?? warning.message),
    );

  // Data replaced from outside still needs its warnings reported.
  useEffect(() => report(data), [generation.current, formSchema]);

  const form = useRef<HTMLFormElement>(null);
  const readForm = () => {
    if (!form.current) return;
    const next = shapeFormData(new FormData(form.current), formSchema);
    reported.current = next;
    report(next);
  };
  const renderers = useMemo(
    () => [...defaultRenderers, ...previewRenderers],
    [],
  );

  return (
    <form
      ref={form}
      className="flex-1 margin-top-2 simpler-apply-form"
      onChange={readForm}
      onSubmit={(event) => event.preventDefault()}
      noValidate
    >
      {/* Start the frontend's headings below an h2, since the preview's top sections are h3. */}
      <HeadingLevel level={2}>
        <PreviewWarnings.Provider value={errors ?? []}>
          <JsonFormsFields
            key={`${generation.current}-${showErrors}`}
            schema={formSchema as JsonSchema}
            uischema={uischema}
            data={data as object}
            warnings={errors ?? []}
            renderers={renderers}
            // Adding or deleting a list entry changes no input, so read the form on every change.
            onChange={readForm}
          />
        </PreviewWarnings.Provider>
      </HeadingLevel>
    </form>
  );
};
