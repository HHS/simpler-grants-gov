import type { JsonSchema, UISchemaElement } from "@jsonforms/core";

import { findUnsupportedControls } from "src/components/apply-form/jsonforms/load";

const schema: JsonSchema = {
  type: "object",
  properties: {
    title: { type: "string" },
    contacts: {
      type: "array",
      items: { type: "object", properties: { role: { type: "string" } } },
    },
  },
};

describe("findUnsupportedControls", () => {
  it("returns nothing when every control points to a property", () => {
    const uischema = {
      type: "VerticalLayout",
      elements: [
        { type: "Control", scope: "#/properties/title" },
        { type: "Control", scope: "#/properties/contacts" },
      ],
    } as UISchemaElement;

    expect(findUnsupportedControls(uischema, schema)).toEqual([]);
  });

  it("returns a control that points to no property", () => {
    const uischema = {
      type: "Group",
      elements: [{ type: "Control", scope: "#/properties/missing" }],
    } as UISchemaElement;

    expect(findUnsupportedControls(uischema, schema)).toEqual([
      "#/properties/missing",
    ]);
  });

  it("reads a list's detail against one entry, and reports it under the list", () => {
    const uischema = {
      type: "Control",
      scope: "#/properties/contacts",
      options: {
        detail: {
          type: "VerticalLayout",
          elements: [
            { type: "Control", scope: "#/properties/role" },
            { type: "Control", scope: "#/properties/missing" },
          ],
        },
      },
    } as UISchemaElement;

    expect(findUnsupportedControls(uischema, schema)).toEqual([
      "#/properties/contacts -> #/properties/missing",
    ]);
  });
});
