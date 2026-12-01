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
import UswdsTextAreaControl, {
  uswdsTextAreaControlTester,
} from "./UswdsTextAreaControl";

const summary: JsonSchema = {
  type: "string",
  title: "Summary",
  minLength: 1,
  maxLength: 1000,
};

const fields: [string, Field][] = [
  ["a long text field", { schema: summary, data: "A summary" }],
  ["an empty long text field", { schema: summary }],
  ["a field the layout labels", { schema: summary, label: "Abstract" }],
  [
    "a field the layout describes",
    {
      schema: { ...summary, description: "From the schema." },
      description: "From the layout.",
    },
  ],
  [
    "a described field",
    { schema: { ...summary, description: "Up to 1,000 characters." } },
  ],
  ["a required field", { schema: summary, required: true }],
  ["a field with a warning", { schema: summary, warning: "Enter a summary" }],
  ["a disabled field", { schema: summary, data: "Locked", disabled: true }],
];

describe("UswdsTextAreaControl", () => {
  it("labels an untitled field with its property name, where the SGG text area shows no label", () => {
    renderNative(UswdsTextAreaControl, {
      schema: { type: "string", maxLength: 1000 },
    });

    expect(screen.getByLabelText("Field")).toBeInTheDocument();
  });

  it.each(fields)("renders the SGG text area's markup for %s", (_, field) => {
    expect(markup(renderNative(UswdsTextAreaControl, field))).toEqual(
      markup(renderSgg(field)),
    );
  });

  it.each(fields)(
    "submits what the SGG text area submits for %s",
    (_, field) => {
      expect(submitted(renderNative(UswdsTextAreaControl, field))).toEqual(
        submitted(renderSgg(field)),
      );
    },
  );

  it.each<[string, Field, string]>([
    ["new", { schema: summary }, "A new summary"],
    ["cleared", { schema: summary, data: "A summary" }, ""],
  ])(
    "gives a %s answer the type the save action gives it",
    async (_, field, typed) => {
      const { emitted, saved } = await changeAndSave(
        UswdsTextAreaControl,
        field,
        () =>
          fireEvent.change(screen.getByRole("textbox"), {
            target: { value: typed },
          }),
      );

      expect(emitted).toEqual(saved);
    },
  );
});

describe("uswdsTextAreaControlTester", () => {
  it.each<[string, JsonSchema, { widget?: string; print?: boolean }, number]>([
    ["names no widget on a long text field", summary, {}, RANK.DEFAULT],
    ["names TextArea", summary, { widget: "TextArea" }, RANK.DEFAULT],
    [
      "names TextArea on a short text field",
      { type: "string", maxLength: 60 },
      { widget: "TextArea" },
      RANK.DEFAULT,
    ],
    [
      "names no widget on a short text field",
      { type: "string", maxLength: 255 },
      {},
      NOT_APPLICABLE,
    ],
    [
      "names no widget on a long enum field",
      { type: "string", maxLength: 1000, enum: ["a"] },
      {},
      NOT_APPLICABLE,
    ],
    ["names another widget", summary, { widget: "Text" }, NOT_APPLICABLE],
    [
      "pins the SGG text area",
      summary,
      { widget: "LegacyTextArea" },
      NOT_APPLICABLE,
    ],
    [
      "names TextAreaPreview",
      summary,
      { widget: "TextAreaPreview" },
      NOT_APPLICABLE,
    ],
    ["names no widget in print", summary, { print: true }, NOT_APPLICABLE],
    [
      "names TextArea on an object",
      { type: "object", properties: {} },
      { widget: "TextArea" },
      NOT_APPLICABLE,
    ],
  ])("ranks a control that %s", (_, fieldSchema, options, rank) => {
    expect(rankFor(uswdsTextAreaControlTester, fieldSchema, options)).toBe(
      rank,
    );
  });
});
