import type { RJSFSchema } from "@rjsf/utils";
import { shapeFormData } from "src/utils/applyForm/applyFormUtils";

import { toSchemaValue } from "./buildSggWidgetProps";

/*
  Type parity: a controlled SGG widget's value, after toSchemaValue, has the type the save
  action gives the same answer when it reads the <form> (shapeFormData). Rules read JSON
  Forms' data, so a mismatch would make a rule disagree with the saved answer.
*/

const saved = (schema: RJSFSchema, submitted: string): unknown => {
  const formData = new FormData();
  formData.set("field", submitted);
  return shapeFormData<Record<string, unknown>>(formData, {
    type: "object",
    properties: { field: schema },
  }).field;
};

describe("toSchemaValue", () => {
  it.each<[string, RJSFSchema, unknown, string]>([
    ["text", { type: "string" }, "Saved title", "Saved title"],
    ["number text", { type: "number" }, "12.5", "12.5"],
    ["integer text", { type: "integer" }, "3", "3"],
    ["date", { type: "string", format: "date" }, "2026-11-30", "2026-11-30"],
    ["select", { type: "string", enum: ["a", "b"] }, "a", "a"],
    ["yes/no radio", { type: "boolean" }, true, "true"],
    ["checked checkbox", { type: "boolean" }, true, "true"],
    ["attachment", { type: "string", format: "uuid" }, "1f0e", "1f0e"],
    ["cleared text", { type: "string" }, undefined, ""],
    ["cleared number", { type: "number" }, "", ""],
  ])(
    "gives a %s answer the type the save action gives it",
    (_, schema, emitted, submitted) => {
      expect(toSchemaValue(schema, emitted)).toEqual(saved(schema, submitted));
    },
  );

  it("keeps false for an unchecked checkbox, which the save action leaves out", () => {
    expect(toSchemaValue({ type: "boolean" }, false)).toBe(false);
  });
});
