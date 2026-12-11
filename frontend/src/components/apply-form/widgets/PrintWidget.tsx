import { FormContextType, RJSFSchema, StrictRJSFSchema } from "@rjsf/utils";
import clsx from "clsx";
import { UswdsWidgetProps } from "src/types/applyForm/types";

import { FormGroup } from "@trussworks/react-uswds";

function PrintWidget<
  T = unknown,
  S extends StrictRJSFSchema = RJSFSchema,
  F extends FormContextType = never,
>({
  id,
  required,
  schema,
  value,
  formClassName,
  inputClassName,
  uiSchemaField,
}: UswdsWidgetProps<T, S, F>) {
  const { description, title } = schema as S;
  const toDisplay = (inputValue: unknown): string => {
    if (inputValue === null || inputValue === undefined) {
      return schema.type === "boolean" ? "No" : "";
    }

    if (typeof inputValue === "string") return inputValue;
    if (typeof inputValue === "boolean") return inputValue ? "Yes" : "No";
    if (typeof inputValue === "number" || typeof inputValue === "bigint")
      return String(inputValue);
    if (Array.isArray(inputValue))
      return inputValue.filter((v) => v !== null && v !== undefined).join(", ");

    console.warn("Unknown value type ", typeof inputValue);
    return JSON.stringify(inputValue);
  };

  return (
    <FormGroup className={formClassName} key={`form-group__text-input--${id}`}>
      <div className="text-bold">
        {title}
        {required && (
          <span className="usa-hint usa-hint--required text-no-underline">
            *
          </span>
        )}
      </div>
      {uiSchemaField &&
        "printDescription" in uiSchemaField &&
        uiSchemaField.printDescription &&
        description && (
          <p className="text-base-dark margin-top-0">{description}</p>
        )}
      <div
        data-testid={id}
        className={clsx("text-pre-wrap", inputClassName)}
        id={id}
        key={id}
      >
        {toDisplay(value)}
      </div>
    </FormGroup>
  );
}

export default PrintWidget;
