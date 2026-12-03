import type { RJSFSchema } from "@rjsf/utils";
import { getByPointer } from "src/utils/formData/formDataUtils";

/*
  Read a JSON schema by the definition pointers the SGG UI schema uses
  (`/properties/people/items/properties/name`).
*/

export type Definition = `/properties/${string}`;

/** `#/properties/a/properties/b` -> `/properties/a/properties/b` */
export const scopeToDefinition = (scope: string): Definition | undefined =>
  scope.startsWith("#/properties/")
    ? (scope.slice(1) as Definition)
    : undefined;

/** Convert `people.0.bio` to `/properties/people/items/properties/bio`, the value's definition. */
export const dataPathToDefinition = (path: string | undefined): string =>
  (path ?? "")
    .split(".")
    .filter(Boolean)
    .map((segment) =>
      /^\d+$/.test(segment) ? "/items" : `/properties/${segment}`,
    )
    .join("");

export const schemaAt = (
  schema: RJSFSchema,
  definition: string,
): RJSFSchema | undefined => {
  try {
    const found = getByPointer(schema, definition);
    return found && typeof found === "object" ? found : undefined;
  } catch {
    return undefined;
  }
};

export const isObjectSchema = (schema: RJSFSchema): boolean =>
  !!schema.properties && typeof schema.properties === "object";

export const itemSchema = (schema: RJSFSchema): RJSFSchema | undefined =>
  schema.type === "array" &&
  schema.items &&
  typeof schema.items === "object" &&
  !Array.isArray(schema.items)
    ? schema.items
    : undefined;

/** Every leaf beneath an object, in declaration order, as definition pointers. */
export const leafDefinitions = (
  schema: RJSFSchema,
  base: Definition,
): Definition[] =>
  isObjectSchema(schema)
    ? Object.entries(schema.properties as Record<string, RJSFSchema>).flatMap(
        ([name, child]) => leafDefinitions(child, `${base}/properties/${name}`),
      )
    : [base];
