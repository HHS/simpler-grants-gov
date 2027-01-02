import type { RJSFSchema } from "@rjsf/utils";
import type { ErrorObject } from "ajv";
import Ajv2020 from "ajv/dist/2020";
import { get, set, unset } from "lodash";

/** A validation warning in the API's format. `field` is a path like $.people[0].name. */
type ValidationWarning = {
  field: string;
  message: string;
  type: string;
  value: string | null;
};

/** Convert an Ajv path like /people/0/name to the API's format, $.people[0].name. */
const toField = (instancePath: string) =>
  `$${instancePath.replace(/\/(\d+)(?=\/|$)/g, "[$1]").replace(/\//g, ".")}`;

const toDataPath = (field: string) => field.replace(/^\$\.?/, "");

const compile = (jsonSchema: RJSFSchema) => {
  try {
    return new Ajv2020({
      allErrors: true,
      strict: false,
      validateFormats: false,
      validateSchema: false,
      // Accept the same patterns as the API, like \d{3}\-\d{4}.
      unicodeRegExp: false,
    }).compile(jsonSchema);
  } catch {
    return undefined;
  }
};

/**
 * Add a warning for each required question in a missing section. The API reports only the
 * section, e.g. $.contacts. Fill it with a blank value and validate again to find its questions.
 */
export const expandMissingSections = (
  warnings: ValidationWarning[],
  jsonSchema: RJSFSchema,
  formData: object = {},
): ValidationWarning[] => {
  let missing = warnings
    .filter(({ type }) => type === "required" || type === "minItems")
    .map(({ field }) => field);
  const validate = missing.length ? compile(jsonSchema) : undefined;
  if (!validate) return warnings;

  const data = JSON.parse(JSON.stringify(formData)) as object;
  const getErrors = (): ErrorObject[] => {
    validate(data);
    return validate.errors ?? [];
  };
  const expanded = [...warnings];

  // Each pass fills the sections that the previous pass found.
  while (missing.length) {
    const isList = (field: string) =>
      Array.isArray(get(data, toDataPath(field)));
    let sections = missing.filter(isList);
    let remaining = missing.filter((field) => !isList(field));
    // Try an object, then a list with one entry. Any other type isn't a section.
    for (const getBlank of [() => ({}), () => [{}]]) {
      remaining.forEach((field) => set(data, toDataPath(field), getBlank()));
      const wrongType = new Set(
        getErrors()
          .filter(({ keyword }) => keyword === "type")
          .map(({ instancePath }) => toField(instancePath)),
      );
      const isWrongType = (field: string) =>
        wrongType.has(field) || wrongType.has(`${field}[0]`);
      sections = sections.concat(remaining.filter((f) => !isWrongType(f)));
      remaining = remaining.filter(isWrongType);
      remaining.forEach((field) => unset(data, toDataPath(field)));
    }

    // Add blank entries to lists that have fewer than minItems.
    getErrors()
      .filter(({ keyword }) => keyword === "minItems")
      .forEach(({ instancePath, params }) => {
        const field = toField(instancePath);
        if (!sections.includes(field)) return;
        const entries = get(data, toDataPath(field)) as unknown[];
        const { limit } = params as { limit: number };
        while (entries.length < limit) entries.push({});
      });

    const known = new Set(expanded.map(({ field }) => field));
    const found = new Map<string, ValidationWarning>();
    getErrors()
      .filter(
        ({ keyword, schemaPath }) =>
          keyword === "required" &&
          // Skip anyOf and oneOf, since only one of their options has to match.
          !/\/(anyOf|oneOf)\/\d+\//.test(schemaPath),
      )
      .forEach(({ instancePath, params }) => {
        const parent = toField(instancePath);
        const name = (params as { missingProperty: string }).missingProperty;
        const field = `${parent}.${name}`;
        const inSection = sections.some(
          (section) =>
            parent.replace(/\[\d+\]$/, "") === section || parent === section,
        );
        if (inSection && !known.has(field)) {
          found.set(field, {
            field,
            message: `'${name}' is a required property`,
            type: "required",
            value: null,
          });
        }
      });
    expanded.push(...found.values());
    missing = [...found.keys()];
  }
  return expanded;
};
