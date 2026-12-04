"use client";

import {
  and,
  rankWith,
  schemaMatches,
  type ControlProps,
  type OwnPropsOfEnum,
} from "@jsonforms/core";
import { withJsonFormsEnumProps } from "@jsonforms/react";

import { useEffect, useRef } from "react";
import { FormGroup, Select } from "@trussworks/react-uswds";

import { dataPathToHtmlName } from "src/components/apply-form/jsonforms/answers";
import { controlDescription } from "src/components/apply-form/jsonforms/renderers/controlDescription";
import { isFieldRequired } from "src/components/apply-form/jsonforms/renderers/isFieldRequired";
import { useFieldHeadingId } from "src/components/apply-form/jsonforms/renderers/layouts/HeadingLevel";
import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";
import { toSchemaValue } from "src/components/apply-form/jsonforms/renderers/toSchemaValue";
import { DynamicFieldLabel } from "src/components/core/forms/DynamicFieldLabel";
import { FieldErrors } from "src/components/core/forms/FieldErrors";
import { controlWarnings, describedBy, isNativeControl } from "./nativeControl";

/** The first option, which leaves the field unanswered. */
const EMPTY_OPTION = { value: "", label: "- Select -" };

/**
 * Render an enum field as a USWDS select, with the markup of the SGG `SelectWidget`. Label
 * each option with JSON Forms' translation of its value (`options`).
 */
export const UswdsSelectControl = (props: ControlProps & OwnPropsOfEnum) => {
  const { path, schema, rootSchema, errors, enabled } = props;
  const fieldHeadingId = useFieldHeadingId();
  const isScalar =
    typeof props.data === "string" || typeof props.data === "number";
  const value = props.data && isScalar ? String(props.data) : "";
  // Run uncontrolled, with the default kept equal to the answer: React 19 resets the page's
  // form after each save, which puts a controlled select on its first option
  // (https://github.com/facebook/react/issues/30580).
  const selectRef = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    const select = selectRef.current;
    if (!select) return;
    for (const option of Array.from(select.options)) {
      option.defaultSelected = option.value === value;
    }
    select.value = value;
  }, [value]);
  if (!props.visible) return null;

  const id = dataPathToHtmlName(path);
  const required = isFieldRequired(rootSchema, path);
  const warnings = controlWarnings(errors);

  return (
    <FormGroup error={warnings.length ? true : undefined}>
      <DynamicFieldLabel
        idFor={id}
        title={props.label}
        required={required}
        description={controlDescription(props)}
      />
      {warnings.length > 0 && (
        <FieldErrors fieldName={id} rawErrors={warnings} />
      )}
      <Select
        inputRef={selectRef}
        id={id}
        name={id}
        defaultValue={value}
        required={required}
        disabled={!enabled}
        onChange={(event) =>
          props.handleChange(path, toSchemaValue(schema, event.target.value))
        }
        aria-describedby={describedBy(id, warnings, fieldHeadingId)}
      >
        {[EMPTY_OPTION, ...(props.options ?? [])].map((option) => (
          <option key={option.label} value={String(option.value)}>
            {option.label}
          </option>
        ))}
      </Select>
    </FormGroup>
  );
};

/**
 * Match an enum field, or a field the layout names Select. Leave yes/no fields to the SGG
 * select, which labels their options Yes and No.
 */
export const uswdsSelectControlTester = rankWith(
  RANK.DEFAULT,
  and(
    isNativeControl({
      widgets: ["Select"],
      fieldMatches: (fieldSchema) => Boolean(fieldSchema.enum?.length),
    }),
    schemaMatches((fieldSchema) => fieldSchema.type !== "boolean"),
  ),
);

export default withJsonFormsEnumProps(UswdsSelectControl);
