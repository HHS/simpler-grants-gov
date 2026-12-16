import type { JsonFormsCore } from "@jsonforms/core";

/*
  Show the API's validation warnings through JSON Forms' own error channel.
*/

/**
 * A validation warning from the API. `field` is the value's path in JSONPath form
 * (`$.people[0].name`); `formatted` is the message reworded for applicants, when the page
 * has one. `definition` is the schema pointer of the field the page matched the warning to
 * (`/properties/people/items/properties/name/properties/first_name`), when it has one.
 */
export type ApiWarning = {
  field: string;
  message: string;
  formatted?: string;
  definition?: string;
};

type ErrorObject = NonNullable<JsonFormsCore["additionalErrors"]>[number];

/**
 * Convert the API's warnings to JSON Forms errors, which JSON Forms shows on the control at
 * each warning's path. `$.people[0].name` becomes `/people/0/name`. Show a message once per
 * control: the page's warning setup returns each list entry's warnings twice.
 */
export const toAdditionalErrors = (warnings: ApiWarning[]): ErrorObject[] => {
  const errors = warnings.map((warning) => ({
    instancePath: toPointer(warningSegments(warning)),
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

/**
 * The path segments of the value a warning belongs on. When the API reports a missing
 * object (`$.applicant.name`), the page splits the warning into one per required child and
 * names the child in `definition`; point at that child, since no control shows the object.
 */
const warningSegments = ({ field, definition }: ApiWarning): string[] => {
  const fieldSegments = fieldToSegments(field);
  const definitionSegments = definition ? definitionToSegments(definition) : [];
  const childSegments = definitionSegments.slice(fieldSegments.length);
  const isParent = fieldSegments.every((segment, index) =>
    definitionSegments[index] === ITEM
      ? /^\d+$/.test(segment)
      : definitionSegments[index] === segment,
  );
  // Without an index for a list below the field, the child's path is unknown.
  return isParent &&
    childSegments.length &&
    childSegments.every((segment): segment is string => segment !== ITEM)
    ? [...fieldSegments, ...childSegments]
    : fieldSegments;
};

const ITEM = Symbol("item");

/** `$.people[0].first_name` -> `["people", "0", "first_name"]` */
const fieldToSegments = (field: string): string[] =>
  field
    .replace(/^\$/, "")
    .replace(/\[(\d+)\]/g, ".$1")
    .split(".")
    .filter(Boolean);

/** `/properties/people/items/properties/name` -> `["people", ITEM, "name"]` */
const definitionToSegments = (definition: string): (string | typeof ITEM)[] => {
  const parts = definition.split("/").filter(Boolean);
  const segments: (string | typeof ITEM)[] = [];
  for (let index = 0; index < parts.length; index++) {
    if (parts[index] === "items") segments.push(ITEM);
    else if (parts[index] === "properties") segments.push(parts[++index]);
    else return [];
  }
  return segments;
};

/** `["people", "0", "first_name"]` -> `/people/0/first_name` */
const toPointer = (segments: string[]): string =>
  segments
    .map((segment) => `/${segment.replace(/~/g, "~0").replace(/\//g, "~1")}`)
    .join("");
