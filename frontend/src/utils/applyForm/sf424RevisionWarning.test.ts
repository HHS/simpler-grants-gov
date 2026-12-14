import fs from "fs";
import path from "path";
import type { RJSFSchema } from "@rjsf/utils";
import { getWarningLinkText } from "src/app/[locale]/(base)/workspace/applications/[applicationId]/form/[appFormId]/_components/ApplyFormMessage";
import {
  buildWarningTree,
  processFormSchema,
} from "src/utils/applyForm/applyFormUtils";

import { prepareJsonFormsUiSchema } from "src/components/apply-form/jsonforms/server";

jest.mock("src/services/logger/simplerLogger", () => ({
  logger: { warn: jest.fn(), error: jest.fn(), info: jest.fn() },
}));

const FORMS = path.resolve(
  __dirname,
  "../../../../api/src/form_schema/forms/sf424_generated/1/0",
);

type Json = Record<string, unknown>;

const readJson = (file: string) =>
  JSON.parse(fs.readFileSync(path.join(FORMS, file), "utf8")) as Json;

/** Replace each `$ref` with what it points to, as the API does before it serves a form. */
const dereference = (node: unknown, root: Json): unknown => {
  if (Array.isArray(node)) return node.map((item) => dereference(item, root));
  if (!node || typeof node !== "object") return node;
  const { $ref } = node as { $ref?: unknown };
  if (typeof $ref === "string" && $ref.startsWith("#/")) {
    const target = $ref
      .slice(2)
      .split("/")
      .reduce<unknown>((at, key) => (at as Json)[key], root);
    return dereference(target, root);
  }
  return Object.fromEntries(
    Object.entries(node).map(([key, value]) => [key, dereference(value, root)]),
  );
};

describe("a SF-424 Revision saved without a revision type", () => {
  it("shows the warning on the revision type dropdown", () => {
    const raw = readJson("json_schema.json");
    const jsonSchema = dereference(raw, raw) as RJSFSchema;
    const uiSchema = prepareJsonFormsUiSchema({
      formId: "sf424_generated",
      formName: "sf424_generated",
      uiSchema: readJson("ui_schema.json") as never,
      jsonSchema,
    });
    const { formSchema, conditionalValidationRules } =
      processFormSchema(jsonSchema);

    const warnings = buildWarningTree(
      uiSchema,
      null,
      [
        {
          field: "$.application.revision",
          message: "'revision' is a required property",
          type: "required",
          value: null,
        },
      ],
      formSchema,
      {
        conditionalValidationRules,
        formData: { application: { application_type: "Revision" } },
      },
    ).map((warning) => ({
      fieldId: warning.htmlField,
      message: getWarningLinkText(warning),
    }));

    expect(warnings).toEqual([
      {
        fieldId: "application--revision--type",
        message: "If Revision, select appropriate letter(s) is required",
      },
    ]);
  });
});
