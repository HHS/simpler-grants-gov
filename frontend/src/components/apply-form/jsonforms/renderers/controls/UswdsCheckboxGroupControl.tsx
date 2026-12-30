"use client";

import {
  and,
  isControl,
  rankWith,
  schemaMatches,
  type ControlElement,
  type ControlProps,
  type DispatchPropsOfMultiEnumControl,
  type JsonSchema,
  type OwnPropsOfControl,
  type OwnPropsOfEnum,
} from "@jsonforms/core";
import { withJsonFormsMultiEnumProps } from "@jsonforms/react";

import { useEffect, useRef, type ComponentType } from "react";
import { Checkbox, Fieldset, FormGroup } from "@trussworks/react-uswds";

import { dataPathToHtmlName } from "src/components/apply-form/jsonforms/answers";
import { controlDescription } from "src/components/apply-form/jsonforms/renderers/controlDescription";
import { isFieldRequired } from "src/components/apply-form/jsonforms/renderers/isFieldRequired";
import { useFieldHeadingId } from "src/components/apply-form/jsonforms/renderers/layouts/HeadingLevel";
import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";
import { toSchemaValue } from "src/components/apply-form/jsonforms/renderers/toSchemaValue";
import { FieldErrors } from "src/components/core/forms/FieldErrors";
import { controlWarnings, describedBy } from "./nativeControl";

/** The `options.widget` value that renders a list of choices as checkboxes. */
export const CHECKBOX_GROUP_WIDGET = "CheckboxGroup";

/** Return the answer as a list of strings, the type of each checkbox's value. */
const selectedValues = (data: unknown): string[] =>
  Array.isArray(data) ? data.map(String) : [];

/** Return the help for each choice from `options.optionDescriptions`, keyed by stored value. */
const optionDescriptions = (
  uischema: ControlElement,
): Record<string, string> => {
  const descriptions = (uischema.options as { optionDescriptions?: unknown })
    ?.optionDescriptions;
  return descriptions && typeof descriptions === "object"
    ? (descriptions as Record<string, string>)
    : {};
};

/**
 * Render a list of enum values as a USWDS checkbox fieldset: the field's label is the legend,
 * each choice is a checkbox, and the help for each choice from `options.optionDescriptions`
 * is under its checkbox. The checkboxes share the field's name, so each checked box submits
 * its value, and the save action reads the values as the list.
 */
export const UswdsCheckboxGroupControl = (
  props: ControlProps & OwnPropsOfEnum & DispatchPropsOfMultiEnumControl,
) => {
  const { path, rootSchema, errors, enabled, uischema } = props;
  const fieldHeadingId = useFieldHeadingId();
  const selected = selectedValues(props.data);
  // React 19 resets the page's form after each save, which sets each checkbox to its
  // default. Keep each default equal to the answer, as the single checkbox control does.
  const groupRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    groupRef.current
      ?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
      .forEach((input) => {
        input.defaultChecked = selected.includes(input.value);
      });
  }, [selected]);
  if (!props.visible) return null;

  const id = dataPathToHtmlName(path);
  const required = isFieldRequired(rootSchema, path);
  const warnings = controlWarnings(errors);
  const choices = props.options ?? [];
  const descriptions = optionDescriptions(uischema);

  const itemsSchema: JsonSchema = Array.isArray(props.schema.items)
    ? {}
    : (props.schema.items ?? {});
  const toggle = (value: string, checked: boolean) => {
    const next = choices
      .map((choice) => String(choice.value))
      .filter((choice) =>
        choice === value ? checked : selected.includes(choice),
      )
      .map((choice) => toSchemaValue(itemsSchema, choice));
    props.handleChange(path, next.length ? next : undefined);
  };

  const descriptionId = `description-for-${id}`;
  const description = controlDescription(props);

  return (
    <FormGroup error={warnings.length ? true : undefined}>
      <Fieldset
        legend={
          <>
            {props.label}
            {required && (
              <span className="usa-hint usa-hint--required text-no-underline">
                *
              </span>
            )}
          </>
        }
        aria-describedby={
          [
            description ? descriptionId : undefined,
            describedBy(id, warnings, fieldHeadingId),
          ]
            .filter(Boolean)
            .join(" ") || undefined
        }
      >
        <div ref={groupRef}>
          {description && (
            <p id={descriptionId} className="text-base-dark margin-top-0">
              {description}
            </p>
          )}
          {warnings.length > 0 && (
            <FieldErrors fieldName={id} rawErrors={warnings} />
          )}
          {choices.map((choice, index) => {
            const value = String(choice.value);
            return (
              <Checkbox
                key={value}
                // Give the first checkbox the field's id, so the error summary link focuses
                // it. A focusable fieldset would take focus on each label click.
                id={index === 0 ? id : `${id}-${index}`}
                // Match the radio options' spacing. The apply form removes the margin
                // above checkbox labels.
                className="margin-top-105"
                name={id}
                label={choice.label}
                labelDescription={descriptions[value]}
                value={value}
                checked={selected.includes(value)}
                disabled={!enabled}
                onChange={(event) => toggle(value, event.target.checked)}
              />
            );
          })}
        </div>
      </Fieldset>
    </FormGroup>
  );
};

/** Whether a field is a list of enum values, like `{ type: "array", items: { enum } }`. */
const isEnumList = (fieldSchema: JsonSchema): boolean =>
  fieldSchema.type === "array" &&
  Boolean((fieldSchema.items as JsonSchema | undefined)?.enum?.length);

/**
 * Match a list of enum values whose layout names CheckboxGroup. Decline in print, which stays
 * on the SGG print widget.
 */
export const uswdsCheckboxGroupControlTester = rankWith(
  RANK.DEFAULT,
  and(
    isControl,
    (_uischema, _schema, context) =>
      !(context?.config as { print?: boolean } | undefined)?.print,
    (uischema) =>
      (uischema as ControlElement).options?.widget === CHECKBOX_GROUP_WIDGET,
    schemaMatches(isEnumList),
  ),
);

// The wrapper types addItem and removeItem as props to pass in, though it supplies them itself.
export default withJsonFormsMultiEnumProps(
  UswdsCheckboxGroupControl,
) as ComponentType<OwnPropsOfControl & OwnPropsOfEnum>;
