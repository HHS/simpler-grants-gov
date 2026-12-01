import { NOT_APPLICABLE, type JsonSchema } from "@jsonforms/core";
import { fireEvent, screen } from "@testing-library/react";

import { RANK } from "src/components/apply-form/jsonforms";
import {
  changeAndSave,
  markup,
  rankFor,
  renderNative,
  renderSgg,
  submitted,
  type Field,
} from "./controlParity.test.utils";
import UswdsTextControl, { uswdsTextControlTester } from "./UswdsTextControl";

const title: JsonSchema = {
  type: "string",
  title: "Project Title",
  minLength: 1,
  maxLength: 60,
};
const budget: JsonSchema = { type: "number", title: "Budget" };
const count: JsonSchema = { type: "integer", title: "Count" };
const date: JsonSchema = { type: "string", title: "Date", format: "date" };
const email: JsonSchema = { type: "string", title: "Email", format: "email" };

const fields: [string, Field][] = [
  ["a text field", { schema: title, data: "Saved title" }],
  ["an empty text field", { schema: title }],
  ["a field the layout labels", { schema: title, label: "Name" }],
  [
    "a field the layout describes",
    {
      schema: { ...title, description: "From the schema." },
      description: "From the layout.",
    },
  ],
  [
    "a described field",
    { schema: { ...title, description: "Keep it short." } },
  ],
  ["a required field", { schema: title, required: true }],
  ["a field with a warning", { schema: title, warning: "Enter a title" }],
  ["a disabled field", { schema: title, data: "Locked", disabled: true }],
  ["a number field", { schema: budget, data: 1200.5 }],
  ["a number field at zero", { schema: budget, data: 0 }],
  ["an integer field", { schema: count, data: 3 }],
  ["a date field", { schema: date, data: "2026-11-30" }],
  ["an email field", { schema: email, data: "a@example.com" }],
  [
    "a patterned field",
    { schema: { type: "string", title: "ZIP", pattern: "^\\d{5}$" } },
  ],
  [
    "a field with examples",
    {
      schema: {
        type: "string",
        title: "Color",
        examples: ["red", "blue"],
        default: "green",
      },
    },
  ],
];

describe("UswdsTextControl", () => {
  it("labels an untitled field with its property name, where the SGG text input shows no label", () => {
    renderNative(UswdsTextControl, { schema: { type: "string" }, data: "x" });

    expect(screen.getByLabelText("Field")).toHaveValue("x");
  });

  it.each(fields)("renders the SGG text input's markup for %s", (_, field) => {
    expect(markup(renderNative(UswdsTextControl, field))).toEqual(
      markup(renderSgg(field)),
    );
  });

  it.each(fields)(
    "submits what the SGG text input submits for %s",
    (_, field) => {
      expect(submitted(renderNative(UswdsTextControl, field))).toEqual(
        submitted(renderSgg(field)),
      );
    },
  );

  it.each<[string, Field, string]>([
    ["text", { schema: title }, "New title"],
    ["number", { schema: budget }, "1500.5"],
    ["integer", { schema: count }, "4"],
    ["date", { schema: date }, "2026-12-01"],
    ["email", { schema: email }, "b@example.com"],
    ["cleared text", { schema: title, data: "Saved title" }, ""],
    ["cleared number", { schema: budget, data: 12 }, ""],
  ])(
    "gives a %s answer the type the save action gives it",
    async (_, field, typed) => {
      const { emitted, saved } = await changeAndSave(
        UswdsTextControl,
        field,
        () =>
          fireEvent.change(screen.getByTestId("field"), {
            target: { value: typed },
          }),
      );

      expect(emitted).toEqual(saved);
    },
  );
});

describe("uswdsTextControlTester", () => {
  it.each<[string, JsonSchema, { widget?: string; print?: boolean }, number]>([
    ["names TextPreview", title, { widget: "TextPreview" }, RANK.OPT_IN],
    [
      "names TextPreview on a number field",
      budget,
      { widget: "TextPreview" },
      RANK.OPT_IN,
    ],
    ["names no widget", title, {}, NOT_APPLICABLE],
    ["names another widget", title, { widget: "Print" }, NOT_APPLICABLE],
    [
      "names TextPreview in print",
      title,
      { widget: "TextPreview", print: true },
      NOT_APPLICABLE,
    ],
    [
      "names TextPreview on a list",
      { type: "array", items: { type: "string" } },
      { widget: "TextPreview" },
      NOT_APPLICABLE,
    ],
  ])("ranks a control that %s", (_, fieldSchema, options, rank) => {
    expect(rankFor(uswdsTextControlTester, fieldSchema, options)).toBe(rank);
  });
});
