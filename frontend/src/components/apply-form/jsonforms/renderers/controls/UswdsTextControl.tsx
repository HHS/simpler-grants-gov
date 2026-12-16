"use client";

import { rankWith, type ControlProps } from "@jsonforms/core";
import { withJsonFormsControlProps } from "@jsonforms/react";

import type { ComponentProps } from "react";
import { FormGroup, TextInput } from "@trussworks/react-uswds";

import { dataPathToHtmlName } from "src/components/apply-form/jsonforms/answers";
import { controlDescription } from "src/components/apply-form/jsonforms/renderers/controlDescription";
import { isFieldRequired } from "src/components/apply-form/jsonforms/renderers/isFieldRequired";
import { useFieldHeadingId } from "src/components/apply-form/jsonforms/renderers/layouts/HeadingLevel";
import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";
import { toSchemaValue } from "src/components/apply-form/jsonforms/renderers/toSchemaValue";
import { DynamicFieldLabel } from "src/components/core/forms/DynamicFieldLabel";
import { FieldErrors } from "src/components/core/forms/FieldErrors";
import {
  controlWarnings,
  describedBy,
  isLongText,
  isNativeControl,
  isTextField,
} from "./nativeControl";

type InputType = ComponentProps<typeof TextInput>["type"];

/**
 * Render a short text, date, email, or number field as a USWDS text input, with the markup
 * of the SGG `TextWidget`.
 */
export const UswdsTextControl = (props: ControlProps) => {
  const { path, schema, rootSchema, errors, enabled } = props;
  const fieldHeadingId = useFieldHeadingId();
  if (!props.visible) return null;

  const id = dataPathToHtmlName(path);
  const required = isFieldRequired(rootSchema, path);
  const warnings = controlWarnings(errors);
  const isNumber = schema.type === "number" || schema.type === "integer";
  const { examples: schemaExamples } = schema as { examples?: unknown };
  const examples = Array.isArray(schemaExamples)
    ? (schemaExamples as string[])
    : undefined;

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
      <TextInput
        data-testid={id}
        minLength={schema.minLength}
        maxLength={schema.maxLength}
        id={id}
        type={inputType(schema)}
        name={id}
        aria-required={required}
        disabled={!enabled}
        list={examples ? `${id}__examples` : undefined}
        aria-describedby={describedBy(id, warnings, fieldHeadingId)}
        onChange={(event) =>
          props.handleChange(path, toSchemaValue(schema, event.target.value))
        }
        value={displayValue(props.data, isNumber)}
        validationStatus={warnings.length ? "error" : undefined}
        pattern={schema.pattern || undefined}
      />
      {examples && (
        <datalist id={`${id}__examples`} data-testid={`datalist_${id}`}>
          {examples
            .concat(
              schema.default && !examples.includes(schema.default as string)
                ? [schema.default as string]
                : [],
            )
            .map((example) => (
              <option key={example} value={example} />
            ))}
        </datalist>
      )}
    </FormGroup>
  );
};

/** Return the input type for a field's format or type, as the SGG `TextWidget` picks it. */
const inputType = ({ format, type }: ControlProps["schema"]) => {
  if (format === "email") return "email";
  if (type === "number" || type === "integer") return "number";
  if (format === "password") return "password";
  // TextInput's types leave out date, which the browser supports.
  if (format === "date") return "date" as InputType;
  return "text";
};

/** Return the input's text for an answer; an empty input shows no answer. */
const displayValue = (data: unknown, isNumber: boolean): string | number => {
  if (isNumber) return data || data === 0 ? Number(data) : "";
  const isScalar =
    typeof data === "string" ||
    typeof data === "number" ||
    typeof data === "boolean";
  return data && isScalar ? String(data) : "";
};

export const uswdsTextControlTester = rankWith(
  RANK.DEFAULT,
  isNativeControl({
    widgets: ["Text"],
    fieldMatches: (fieldSchema) =>
      isTextField(fieldSchema) && !isLongText(fieldSchema),
  }),
);

export default withJsonFormsControlProps(UswdsTextControl);
