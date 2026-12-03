"use client";

import { rankWith, type ControlProps } from "@jsonforms/core";
import { withJsonFormsControlProps } from "@jsonforms/react";

import { useEffect, useRef } from "react";
import { Checkbox, FormGroup } from "@trussworks/react-uswds";

import { dataPathToHtmlName } from "src/components/apply-form/jsonforms/answers";
import { controlDescription } from "src/components/apply-form/jsonforms/renderers/controlDescription";
import { isFieldRequired } from "src/components/apply-form/jsonforms/renderers/isFieldRequired";
import { useFieldHeadingId } from "src/components/apply-form/jsonforms/renderers/layouts/HeadingLevel";
import { RANK } from "src/components/apply-form/jsonforms/renderers/rank";
import { toSchemaValue } from "src/components/apply-form/jsonforms/renderers/toSchemaValue";
import { FieldErrors } from "src/components/core/forms/FieldErrors";
import { controlWarnings, describedBy, isNativeControl } from "./nativeControl";

/**
 * Render a yes/no field as a USWDS checkbox, with the markup of the SGG `CheckboxWidget`.
 * Checked submits `true`; unchecked holds `false` in JSON Forms' data, which the save action
 * leaves out.
 */
export const UswdsCheckboxControl = (props: ControlProps) => {
  const { path, schema, rootSchema, errors, enabled } = props;
  const fieldHeadingId = useFieldHeadingId();
  // React 19 resets the page's form after each save, which sets a checkbox to its default.
  // Keep the default equal to the answer, as the SGG checkbox (`defaultChecked`) does.
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (inputRef.current) inputRef.current.defaultChecked = Boolean(props.data);
  }, [props.data]);
  if (!props.visible) return null;

  const id = dataPathToHtmlName(path);
  const required = isFieldRequired(rootSchema, path);
  const warnings = controlWarnings(errors);

  return (
    <FormGroup error={warnings.length ? true : undefined}>
      {warnings.length > 0 && (
        <FieldErrors fieldName={id} rawErrors={warnings} />
      )}
      <Checkbox
        id={id}
        name={id}
        label={
          <>
            {props.label}
            {required && (
              <span className="usa-hint usa-hint--required text-no-underline">
                *
              </span>
            )}
          </>
        }
        labelDescription={controlDescription(props)}
        value="true"
        checked={Boolean(props.data)}
        inputRef={inputRef}
        required={required}
        disabled={!enabled}
        onChange={(event) =>
          props.handleChange(path, toSchemaValue(schema, event.target.checked))
        }
        aria-describedby={describedBy(id, warnings, fieldHeadingId)}
      />
    </FormGroup>
  );
};

export const uswdsCheckboxControlTester = rankWith(
  RANK.DEFAULT,
  isNativeControl({
    widgets: ["Checkbox"],
    fieldMatches: (fieldSchema) => fieldSchema.type === "boolean",
  }),
);

export default withJsonFormsControlProps(UswdsCheckboxControl);
