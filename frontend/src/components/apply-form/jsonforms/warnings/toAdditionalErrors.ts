import type { JsonFormsCore } from "@jsonforms/core";

/*
  Show the API's validation warnings through JSON Forms' own error channel.
*/

/**
 * A validation warning from the API. `field` is the value's path in JSONPath form
 * (`$.people[0].name`); `formatted` is the message reworded for applicants, when the page
 * has one.
 */
export type ApiWarning = {
  field: string;
  message: string;
  formatted?: string;
};

type ErrorObject = NonNullable<JsonFormsCore["additionalErrors"]>[number];

/**
 * Convert the API's warnings to JSON Forms errors, which JSON Forms shows on the control at
 * each warning's path. `$.people[0].name` becomes `/people/0/name`. Show a message once per
 * control: the page's warning setup returns each list entry's warnings twice.
 */
export const toAdditionalErrors = (warnings: ApiWarning[]): ErrorObject[] => {
  const errors = warnings.map((warning) => ({
    instancePath: toPointer(fieldToSegments(warning.field)),
    schemaPath: "",
    keyword: "",
    params: {},
    message: warning.formatted || warning.message,
  }));
  return errors.filter(
    (error, index) =>
      errors.findIndex(
        (other) =>
          other.instancePath === error.instancePath &&
          other.message === error.message,
      ) === index,
  );
};

/** `$.people[0].first_name` -> `["people", "0", "first_name"]` */
const fieldToSegments = (field: string): string[] =>
  field
    .replace(/^\$/, "")
    .replace(/\[(\d+)\]/g, ".$1")
    .split(".")
    .filter(Boolean);

/** `["people", "0", "first_name"]` -> `/people/0/first_name` */
const toPointer = (segments: string[]): string =>
  segments
    .map((segment) => `/${segment.replace(/~/g, "~0").replace(/\//g, "~1")}`)
    .join("");
