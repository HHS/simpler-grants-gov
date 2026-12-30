"use client";

import {
  createTranslator,
  UPDATE_CORE,
  type JsonFormsI18nState,
  type JsonFormsRendererRegistryEntry,
  type JsonSchema,
  type Middleware,
  type UISchemaElement,
} from "@jsonforms/core";
import { JsonForms } from "@jsonforms/react";
import { getSimpleTranslationsSync } from "src/i18n/getMessagesSync";

import { useCallback, useEffect, useMemo, useRef } from "react";

import {
  defaultRenderers,
  FormPage,
  SggWidgetContext,
  type FormPageValue,
  type SggFormContext,
  type SggWidgetContextValue,
} from "src/components/apply-form/jsonforms/renderers";
import {
  dataPathToWarningPath,
  toAdditionalErrors,
  type ApiWarning,
} from "src/components/apply-form/jsonforms/warnings";

export type JsonFormsFieldsProps = {
  // Standard JSON Forms props: same names and meaning as <JsonForms>.
  schema: JsonSchema;
  uischema: UISchemaElement;
  data: object;
  readonly?: boolean;
  config?: { print?: boolean };
  /** Called when the applicant changes an answer, not when the form first loads. */
  onChange?: (state: { data: unknown }) => void;
  /** Replaces the registry, as in JSON Forms. Defaults to `defaultRenderers`. */
  renderers?: JsonFormsRendererRegistryEntry[];

  // Harness props: how the SGG page talks to the form.
  /** The API's validation warnings, shown on the control at each warning's path. */
  warnings: ApiWarning[];
  /**
   * Called when a list entry is deleted, with the list's path in the warnings' format
   * (`$.people`), so the page can move later entries' warnings up.
   */
  onListEntryRemove?: (path: string, index: number) => void;

  // SGG renderer props: remove with renderers/sgg/.
  /** @deprecated What SGG widgets expect from RJSF's formContext. */
  sggFormContext?: SggFormContext;
};

/**
 * Label enum options with the app's `Form` messages, as the SGG select does
 * (`getEnumOptions`), so `AL: Alabama` reads `Alabama`. JSON Forms asks for an option's label
 * with the key `<path>.<value>` and the value as the default; leave every other text as it is.
 * A text that matches by chance is safe: the lookup returns it unchanged unless it's a `Form` key.
 */
const i18n: JsonFormsI18nState = {
  translate: createTranslator((key, defaultMessage) =>
    defaultMessage !== undefined && key.endsWith(`.${defaultMessage}`)
      ? getSimpleTranslationsSync({
          nameSpace: "Form",
          translateableString: defaultMessage,
        })
      : defaultMessage,
  ),
};

/**
 * The body of a form whose UI schema is JSON Forms. JSON Forms holds the answers and
 * evaluates rules; the page passes the API's warnings in and hears about changes and deleted
 * list entries. It renders inside the page's `<form>`, whose FormData the save action still
 * reads (see answers/).
 */
export const JsonFormsFields = ({
  schema,
  uischema,
  data,
  readonly = false,
  config,
  onChange,
  renderers = defaultRenderers,
  warnings,
  onListEntryRemove,
  sggFormContext,
}: JsonFormsFieldsProps) => {
  // JSON Forms resets its data to `data` whenever `additionalErrors` changes, so rebuild the
  // errors only when the warnings' contents change, not on each new array from the page.
  const warningsKey = JSON.stringify(warnings);
  const additionalErrors = useMemo(
    () => toAdditionalErrors(JSON.parse(warningsKey) as ApiWarning[]),
    [warningsKey],
  );

  const formPage = useMemo<FormPageValue>(
    () => ({
      removeListEntry: (path, index) =>
        onListEntryRemove?.(dataPathToWarningPath(path), index),
    }),
    [onListEntryRemove],
  );

  const sggWidgetContext = useMemo<SggWidgetContextValue>(
    () => ({
      formContext: sggFormContext ?? {
        rootSchema: schema as SggFormContext["rootSchema"],
        rootFormData: data,
      },
      isFormLocked: readonly,
    }),
    [sggFormContext, schema, data, readonly],
  );

  // JSON Forms reports its data once on load and again whenever `data` is replaced; report
  // only the applicant's changes. Its report is debounced, so it comes after this effect.
  const loadedData = useRef<unknown>(data);
  useEffect(() => {
    loadedData.current = data;
  }, [data]);
  const handleChange = useCallback(
    ({ data: next }: { data: unknown }) => {
      if (next !== loadedData.current) onChange?.({ data: next });
    },
    [onChange],
  );

  // JSON Forms also resets its data to `data` when only the warnings change, like after a
  // deleted list entry moves them up. Keep the applicant's unsaved answers unless the page
  // passes new data.
  const middleware = useCallback<Middleware>(
    (state, action, reducer) =>
      action.type === UPDATE_CORE && action.data === loadedData.current
        ? reducer(state, { ...action, data: state.data as unknown })
        : reducer(state, action),
    [],
  );

  return (
    <FormPage.Provider value={formPage}>
      <SggWidgetContext.Provider value={sggWidgetContext}>
        <JsonForms
          schema={schema}
          uischema={uischema}
          data={data}
          renderers={renderers}
          readonly={readonly}
          config={config}
          i18n={i18n}
          validationMode="NoValidation"
          additionalErrors={additionalErrors}
          onChange={handleChange}
          middleware={middleware}
        />
      </SggWidgetContext.Provider>
    </FormPage.Provider>
  );
};
