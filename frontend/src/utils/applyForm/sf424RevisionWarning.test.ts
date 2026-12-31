import fs from "fs";
import path from "path";
import type { RJSFSchema } from "@rjsf/utils";
import { getWarningLinkText } from "src/app/[locale]/(base)/workspace/applications/[applicationId]/form/[appFormId]/_components/ApplyFormMessage";
import {
  buildWarningTree,
  processFormSchema,
} from "src/utils/applyForm/applyFormUtils";

import {
  expandMissingSections,
  prepareJsonFormsUiSchema,
} from "src/components/apply-form/jsonforms/server";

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

/** Inline local `$ref`s. The API dereferences form schemas before it returns them. */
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

describe("SF-424 revision type", () => {
  it("shows a required warning when Revision is selected and the type is blank", () => {
    const raw = readJson("json_schema.json");
    const jsonSchema = dereference(raw, raw) as RJSFSchema;
    const uiSchema = prepareJsonFormsUiSchema({
      formId: "sf424_generated",
      formName: "sf424_generated",
      uiSchema: readJson("ui_schema.json") as never,
      jsonSchema,
    });
    const formData = { application: { application_type: "Revision" } };

    const warnings = buildWarningTree(
      uiSchema,
      null,
      expandMissingSections(
        [
          {
            field: "$.application.revision",
            message: "'revision' is a required property",
            type: "required",
            value: null,
          },
        ],
        jsonSchema,
        formData,
      ),
      processFormSchema(jsonSchema).formSchema,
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
