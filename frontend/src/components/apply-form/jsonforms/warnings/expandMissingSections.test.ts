import fs from "fs";
import path from "path";
import type { RJSFSchema } from "@rjsf/utils";

import { expandMissingSections } from "./expandMissingSections";

const whenChanged = (then: RJSFSchema): RJSFSchema => ({
  if: { properties: { changed: { const: true } }, required: ["changed"] },
  then,
});

const schema: RJSFSchema = {
  type: "object",
  // A form can have one rule outside allOf.
  ...whenChanged({
    required: ["details"],
    properties: { details: { required: ["date"] } },
  }),
  properties: {
    changed: { type: "boolean" },
    contact: {
      type: "object",
      properties: { email: { type: "string" }, phone: { type: "string" } },
      anyOf: [{ required: ["email"] }, { required: ["phone"] }],
    },
    // Python accepts this pattern, and Ajv rejects it with its default options.
    code: { type: "string", pattern: "^\\d{3}\\-\\d{4}$" },
    people: {
      type: "array",
      minItems: 2,
      items: {
        type: "object",
        required: ["name"],
        properties: {
          name: {
            type: "object",
            required: ["first"],
            properties: { first: { type: "string" } },
          },
        },
      },
    },
    details: {
      type: "object",
      properties: {
        reason: { type: "string", title: "Reason" },
        date: { type: "string", title: "Date" },
        same_email: { type: "boolean" },
        email: { type: "string", title: "Email" },
        phone: { type: "string", title: "Phone" },
        notes: { type: "string", title: "Notes" },
        former: {
          type: "object",
          properties: { last_name: { type: "string", title: "Last Name" } },
        },
      },
      allOf: [
        {
          if: {
            properties: { same_email: { const: true } },
            required: ["same_email"],
          },
          then: { required: ["phone"] },
          else: { required: ["email"] },
        },
      ],
    },
  },
  allOf: [
    whenChanged({
      required: ["details"],
      properties: { details: { required: ["reason"] } },
    }),
    whenChanged({
      properties: {
        details: {
          required: ["former"],
          properties: { former: { required: ["last_name"] } },
        },
      },
    }),
  ],
};

const required = (field: string) => ({
  field,
  message: `'${field.split(".").at(-1) ?? ""}' is a required property`,
  type: "required",
  value: null,
});

describe("required section is blank", () => {
  it.each([
    [
      "rules on the form and the section",
      "$.details",
      { changed: true },
      [
        "$.details.reason",
        "$.details.date",
        "$.details.email",
        "$.details.former",
        "$.details.former.last_name",
      ],
    ],
    [
      "nested section",
      "$.details.former",
      { changed: true, details: { reason: "Moved" } },
      ["$.details.former.last_name"],
    ],
    [
      "condition doesn't match",
      "$.details",
      { changed: false },
      ["$.details.email"],
    ],
    [
      "section in a list entry",
      "$.people[1].name",
      { people: [{ name: { first: "Ana" } }, {}] },
      ["$.people[1].name.first"],
    ],
    [
      "missing list",
      "$.people",
      {},
      [
        "$.people[0].name",
        "$.people[0].name.first",
        "$.people[1].name",
        "$.people[1].name.first",
      ],
    ],
    [
      "list with fewer entries than minItems",
      "$.people",
      { people: [{ name: { first: "Ana" } }] },
      ["$.people[1].name", "$.people[1].name.first"],
    ],
    ["section with anyOf", "$.contact", {}, []],
    ["missing question", "$.changed", {}, []],
  ])(
    "adds a warning for each required question (%s)",
    (_case, field, formData, added) => {
      const warnings = [required(field)];

      const result = expandMissingSections(warnings, schema, formData);

      expect(result.slice(0, 1)).toEqual(warnings);
      expect(result.slice(1)).toHaveLength(added.length);
      expect(result.slice(1)).toEqual(
        expect.arrayContaining(added.map(required)),
      );
    },
  );

  it("doesn't change the saved answers", () => {
    const formData = { changed: true };

    expandMissingSections([required("$.details")], schema, formData);

    expect(formData).toEqual({ changed: true });
  });

  it("compiles every generated form's schema", () => {
    const forms = path.resolve(
      __dirname,
      "../../../../../../api/src/form_schema/forms",
    );
    const schemas = fs
      .readdirSync(forms)
      .map((form) => path.join(forms, form, "1/0/json_schema.json"))
      .filter((file) => fs.existsSync(file));
    // The missing question is added only when Ajv compiles the schema.
    const getAdded = (file: string) => {
      const form = JSON.parse(fs.readFileSync(file, "utf8")) as RJSFSchema;
      const withSection: RJSFSchema = {
        ...form,
        properties: {
          ...form.properties,
          missing_section: { type: "object", required: ["question"] },
        },
      };
      return expandMissingSections([required("$.missing_section")], withSection)
        .map(({ field }) => field)
        .slice(1);
    };

    expect(schemas.length).toBeGreaterThan(0);
    schemas.forEach((file) =>
      expect([file, getAdded(file)]).toEqual([
        file,
        ["$.missing_section.question"],
      ]),
    );
  });

  it("returns the API's warnings when the schema is invalid", () => {
    const warnings = [required("$.details")];

    expect(
      expandMissingSections(warnings, { type: "invalid" } as never),
    ).toEqual(warnings);
  });
});
