"use client";

import {
  and,
  getControlPath,
  isObjectArrayControl,
  isPrimitiveArrayControl,
  or,
  rankWith,
  schemaSubPathMatches,
  type ArrayLayoutProps,
  type ControlElement,
  type JsonSchema,
  type UISchemaElement,
} from "@jsonforms/core";
import {
  JsonFormsDispatch,
  useJsonForms,
  withJsonFormsArrayLayoutProps,
} from "@jsonforms/react";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Button } from "@trussworks/react-uswds";

import { dataPathToHtmlName } from "src/components/apply-form/jsonforms/answers";
import { useFormPage } from "src/components/apply-form/jsonforms/renderers/FormPage";
import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";
import { USWDSIcon } from "src/components/core/USWDSIcon";
import { Heading, HeadingLevel, useHeadingLevel } from "./HeadingLevel";

/*
  Render a list of objects or plain values at any path (the form's root, inside an object,
  or inside another list's entry). JSON Forms holds the entries; each entry is dispatched at
  its own data path (`people.0`), so rules, sections and nested lists in an entry work as
  they do at the root. A plain value's entry is a control on the entry itself (`#`).
*/

/**
 * Return the layout for one entry: the control's `options.detail`, or a control for each of
 * the item's properties, read-only when the list is.
 */
const entryLayout = (
  uischema: ControlElement,
  items: JsonSchema,
  readonly?: boolean,
): UISchemaElement => {
  const detail = (uischema.options as { detail?: unknown } | undefined)?.detail;
  if (detail && typeof detail === "object" && "type" in detail) {
    return detail as UISchemaElement;
  }
  const layout: UISchemaElement & { elements: ControlElement[] } = {
    type: "VerticalLayout",
    elements: Object.keys(items.properties ?? {}).map((name) => ({
      type: "Control",
      scope: `#/properties/${name}`,
      ...(readonly ? { options: { readonly } } : {}),
    })),
  };
  return layout;
};

/**
 * Match a list of plain values (strings, numbers, booleans). Leave a list of enum values or
 * attachments to its SGG multi-select or attachment widget.
 */
const isPrimitiveListControl = and(
  isPrimitiveArrayControl,
  schemaSubPathMatches(
    "items",
    (items) => !items.enum && items.format !== "uuid",
  ),
);

/** Give each entry a stable id, so deleting an entry doesn't remount the entries after it. */
const useEntryIds = (initialCount: number) => {
  const next = useRef(initialCount);
  const [ids, setIds] = useState(() =>
    Array.from({ length: initialCount }, (_, index) => `entry-${index}`),
  );
  return {
    ids,
    add: () => setIds((current) => [...current, `entry-${next.current++}`]),
    remove: (index: number) =>
      setIds((current) => current.filter((_, i) => i !== index)),
  };
};

/**
 * Render the list's heading, warnings, entries, and add and delete buttons, with the same
 * markup, classes and strings as the SGG field-list widget, so the two look alike.
 */
export const UswdsArrayLayout = (props: ArrayLayoutProps) => {
  const {
    uischema,
    schema,
    arraySchema,
    path,
    data,
    label,
    enabled,
    visible,
    renderers,
    cells,
  } = props;
  const t = useTranslations("Application.applyForm.fieldListWidget");
  const formPage = useFormPage();
  const additionalErrors = useJsonForms().core?.additionalErrors;
  const level = useHeadingLevel();
  const minItems = arraySchema.minItems ?? 0;
  const maxItems = arraySchema.maxItems;
  // Start with the saved entries, padded to minItems.
  const entries = useEntryIds(Math.max(data, minItems));
  if (!visible) return null;

  const options = (uischema.options ?? {}) as {
    description?: string;
    readonly?: boolean;
  };
  const print = Boolean(
    (props.config as { print?: boolean } | undefined)?.print,
  );
  // Title the list with the control's label, as the SGG renderer does, or else its schema's title.
  const title =
    (typeof uischema.label === "string" && uischema.label) ||
    arraySchema.title ||
    label;
  const description = options.description ?? arraySchema.description;
  const htmlId = dataPathToHtmlName(path);
  const headingId = (index: number) =>
    `${htmlId.replace(/\W/g, "-")}-entry-${index + 1}-heading`;
  const isPrimitive = schema.type !== "object" && !schema.properties;
  // A plain value's entry is one control on the entry itself, labeled with the item's title or the list's.
  const detail: UISchemaElement = isPrimitive
    ? {
        type: "Control",
        scope: "#",
        label: schema.title ?? title,
        ...(options.readonly ? { options: { readonly: true } } : {}),
      }
    : entryLayout(uischema, schema, options.readonly);
  const entryLevel = title ? level + 2 : level + 1;

  const locked = !enabled || print;
  const count = entries.ids.length;
  const canAdd = !locked && (maxItems === undefined || count < maxItems);
  const canDelete = !locked && count > minItems;
  const atMax = maxItems !== undefined && count >= maxItems;

  const add = () => {
    if (!canAdd) return;
    entries.add();
    props.addItem(path, isPrimitive ? undefined : {})();
  };
  const remove = (index: number) => {
    if (!canDelete) return;
    // Tell the page, so it moves the warnings on later entries up.
    formPage.removeListEntry(path, index);
    entries.remove(index);
    props.removeItems?.(path, [index])();
  };

  // Show only the warnings on the list itself. JSON Forms' `errors` prop for a list also
  // holds its entries' warnings, which each field shows.
  const listErrors = (additionalErrors ?? [])
    .filter((error) => getControlPath(error) === path)
    .map((error) => error.message ?? "");

  return (
    <div
      id={htmlId}
      aria-label={title || undefined}
      className="field-list-widget border border-base-lighter radius-md padding-2 margin-y-2"
    >
      {title ? (
        <Heading level={level + 1} className="font-sans-md">
          {title}
        </Heading>
      ) : null}
      {description ? <p>{description}</p> : null}
      {listErrors.length > 0 ? (
        <ul className="usa-error-message margin-top-1" aria-live="polite">
          {listErrors.map((error, index) => (
            <li key={`${index}-${error}`}>{error}</li>
          ))}
        </ul>
      ) : null}

      {entries.ids.map((id, index) => (
        <div
          key={id}
          className="field-list-widget__entry padding-y-2 padding-bottom-3"
        >
          <Heading
            level={entryLevel}
            id={headingId(index)}
            className="font-sans-sm margin-bottom-2"
          >
            {title} {index + 1}
          </Heading>

          {/* Set the entry's heading level, and have its heading describe each field in the entry. */}
          <HeadingLevel level={entryLevel} fieldHeadingId={headingId(index)}>
            <JsonFormsDispatch
              uischema={detail}
              schema={schema}
              path={`${path}.${index}`}
              enabled={enabled}
              renderers={renderers}
              cells={cells}
            />
          </HeadingLevel>

          {print ? null : (
            <div className="field-list-widget__entry-controls margin-top-2 padding-top-2 display-flex flex-align-start flex-justify-between">
              {canDelete ? (
                <div />
              ) : (
                <ListHint
                  heading="Would you like to delete this field?"
                  hint={`There is a minimum count of ${minItems}.`}
                />
              )}
              <Button
                type="button"
                onClick={() => remove(index)}
                disabled={!canDelete}
                className="button--danger margin-left-auto"
                outline
                aria-label={`${t("deleteEntry")} ${title} ${index + 1}`}
              >
                <USWDSIcon name="delete" />
                {t("deleteEntry")}
              </Button>
            </div>
          )}
        </div>
      ))}

      {print ? null : (
        <div className="field-list-widget__controls padding-top-2 display-flex flex-align-start flex-justify-between">
          <ListHint
            heading="Do you have another entry to add?"
            hint={
              atMax
                ? `You have reached the maximum count of ${maxItems} entries.`
                : undefined
            }
          />
          <Button
            className="margin-left-auto"
            type="button"
            onClick={add}
            disabled={!canAdd}
            outline
          >
            <USWDSIcon name="add" />
            {t("addEntry")}
          </Button>
        </div>
      )}
    </div>
  );
};

/** A question and hint beside a list's buttons, with FieldListWidget's default text. */
const ListHint = ({ heading, hint }: { heading: string; hint?: string }) => (
  <div>
    <p className="text-bold margin-bottom-05">{heading}</p>
    {hint ? (
      <p className="usa-hint margin-top-0 margin-bottom-0">{hint}</p>
    ) : null}
  </div>
);

/** Match a control on a list of objects or plain values, at any path. */
export const uswdsArrayLayoutTester = rankWith(
  RANK.DEFAULT,
  or(isObjectArrayControl, isPrimitiveListControl),
);

export default withJsonFormsArrayLayoutProps(UswdsArrayLayout);
