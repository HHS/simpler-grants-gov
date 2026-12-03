"use client";

import { rankWith, type ControlProps } from "@jsonforms/core";
import { withJsonFormsControlProps } from "@jsonforms/react";

import { FormGroup, Textarea } from "@trussworks/react-uswds";

import { dataPathToHtmlName } from "src/components/apply-form/jsonforms/answers";
import { controlDescription } from "src/components/apply-form/jsonforms/renderers/controlDescription";
import { isFieldRequired } from "src/components/apply-form/jsonforms/renderers/isFieldRequired";
import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";
import { toSchemaValue } from "src/components/apply-form/jsonforms/renderers/toSchemaValue";
import { DynamicFieldLabel } from "src/components/core/forms/DynamicFieldLabel";
import { FieldErrors } from "src/components/core/forms/FieldErrors";
import {
  controlWarnings,
  isLongText,
  isNativeControl,
  isTextField,
} from "./nativeControl";

/**
 * Render a long text field as a USWDS text area, with the markup of the SGG
 * `TextAreaWidget`.
 */
export const UswdsTextAreaControl = (props: ControlProps) => {
  const { path, schema, rootSchema, errors, enabled } = props;
  if (!props.visible) return null;

  const id = dataPathToHtmlName(path);
  const required = isFieldRequired(rootSchema, path);
  const warnings = controlWarnings(errors);
  const label = props.label;
  const isScalar =
    typeof props.data === "string" ||
    typeof props.data === "number" ||
    typeof props.data === "boolean";

  return (
    <FormGroup error={warnings.length ? true : undefined}>
      <DynamicFieldLabel
        idFor={id}
        title={label}
        required={required}
        description={controlDescription(props)}
      />
      {warnings.length > 0 && (
        <FieldErrors fieldName={id} rawErrors={warnings} />
      )}
      <Textarea
        minLength={schema.minLength}
        maxLength={schema.maxLength}
        id={id}
        name={id}
        aria-required={required}
        disabled={!enabled}
        onChange={(event) =>
          props.handleChange(path, toSchemaValue(schema, event.target.value))
        }
        // Point to the label when there are no warnings, as the SGG text area does.
        aria-describedby={
          warnings.length
            ? `error-for-${id}`
            : label
              ? `label-for-${id}`
              : undefined
        }
        value={isScalar ? String(props.data) : ""}
        error={warnings.length ? true : undefined}
      />
    </FormGroup>
  );
};

export const uswdsTextAreaControlTester = rankWith(
  RANK.DEFAULT,
  isNativeControl({
    widgets: ["TextArea"],
    fieldMatches: (fieldSchema) =>
      isTextField(fieldSchema) && isLongText(fieldSchema),
  }),
);

export default withJsonFormsControlProps(UswdsTextAreaControl);
