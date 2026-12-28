import type { JsonSchema } from "@jsonforms/core";

import { isFieldRequired } from "src/components/apply-form/jsonforms";

const schema: JsonSchema = {
  type: "object",
  required: ["title", "applicant", "people"],
  properties: {
    title: { type: "string" },
    notes: { type: "string" },
    applicant: {
      type: "object",
      required: ["name"],
      properties: { name: { type: "string" }, fax: { type: "string" } },
    },
    payee: {
      type: "object",
      required: ["name"],
      properties: { name: { type: "string" } },
    },
    people: {
      type: "array",
      items: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string" },
          phone: { type: "string" },
          address: {
            type: "object",
            required: ["city"],
            properties: { city: { type: "string" } },
          },
        },
      },
    },
  },
};

describe("isFieldRequired", () => {
  it.each([
    ["title", true],
    ["notes", false],
    ["applicant.name", true],
    ["applicant.fax", false],
    // payee is optional, so its required name isn't marked required.
    ["payee.name", false],
    // A field in a list entry is required whenever the entry exists.
    ["people.0.name", true],
    ["people.3.name", true],
    ["people.0.phone", false],
    ["people.0.address.city", false],
    ["missing.field", false],
    ["", false],
  ])("returns whether %s is required (%s)", (path, required) => {
    expect(isFieldRequired(schema, path)).toBe(required);
  });
});
