import { NOT_APPLICABLE, type JsonSchema } from "@jsonforms/core";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";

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
import UswdsSelectControl, {
  uswdsSelectControlTester,
} from "./UswdsSelectControl";

const state: JsonSchema = {
  type: "string",
  title: "State",
  enum: ["AL: Alabama", "MD: Maryland", "Other"],
};
const year: JsonSchema = { type: "integer", title: "Year", enum: [1, 2, 3] };

const fields: [string, Field][] = [
  ["an answered field", { schema: state, data: "MD: Maryland" }],
  ["an unanswered field", { schema: state }],
  ["a field the layout labels", { schema: state, label: "Home state" }],
  [
    "a field the layout describes",
    {
      schema: { ...state, description: "From the schema." },
      description: "From the layout.",
    },
  ],
  [
    "a described field",
    { schema: { ...state, description: "Where you live." } },
  ],
  ["a required field", { schema: state, required: true }],
  ["a field with a warning", { schema: state, warning: "Select a state" }],
  ["a disabled field", { schema: state, data: "Other", disabled: true }],
  ["a number field", { schema: year, data: 2 }],
];

describe("UswdsSelectControl", () => {
  it.each(fields)("renders the SGG select's markup for %s", (_, field) => {
    expect(markup(renderNative(UswdsSelectControl, field))).toEqual(
      markup(renderSgg(field)),
    );
  });

  it.each(fields)("submits what the SGG select submits for %s", (_, field) => {
    expect(submitted(renderNative(UswdsSelectControl, field))).toEqual(
      submitted(renderSgg(field)),
    );
  });

  it("keeps the answer when the page's form resets after a save", async () => {
    renderNative(UswdsSelectControl, {
      schema: state,
      data: "Other",
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "MD: Maryland" },
    });

    // React 19 resets the page's form after each save.
    act(() => {
      screen.getByRole<HTMLSelectElement>("combobox").form?.reset();
    });

    await waitFor(() =>
      expect(screen.getByRole("combobox")).toHaveValue("MD: Maryland"),
    );
  });

  it("keeps keyboard focus on the select when the answer changes", () => {
    renderNative(UswdsSelectControl, { schema: state });
    const select = screen.getByRole("combobox");
    select.focus();

    fireEvent.change(select, { target: { value: "MD: Maryland" } });

    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it.each<[string, Field, string]>([
    ["text", { schema: state }, "AL: Alabama"],
    ["number", { schema: year }, "3"],
    ["cleared", { schema: state, data: "Other" }, ""],
  ])(
    "gives a %s answer the type the save action gives it",
    async (_, field, chosen) => {
      const { emitted, saved } = await changeAndSave(
        UswdsSelectControl,
        field,
        () =>
          fireEvent.change(screen.getByRole("combobox"), {
            target: { value: chosen },
          }),
      );

      expect(emitted).toEqual(saved);
    },
  );
});

describe("uswdsSelectControlTester", () => {
  it.each<[string, JsonSchema, { widget?: string; print?: boolean }, number]>([
    ["names no widget on an enum field", state, {}, RANK.DEFAULT],
    ["names no widget on a number enum field", year, {}, RANK.DEFAULT],
    ["names Select", state, { widget: "Select" }, RANK.DEFAULT],
    [
      "names Select on a text field",
      { type: "string" },
      { widget: "Select" },
      RANK.DEFAULT,
    ],
    ["names no widget on a text field", { type: "string" }, {}, NOT_APPLICABLE],
    [
      "names Select on a yes/no field",
      { type: "boolean" },
      { widget: "Select" },
      NOT_APPLICABLE,
    ],
    [
      "names no widget on a yes/no enum field",
      { type: "boolean", enum: [true, false] },
      {},
      NOT_APPLICABLE,
    ],
    ["names another widget", state, { widget: "Radio" }, NOT_APPLICABLE],
    ["pins the SGG select", state, { widget: "LegacySelect" }, NOT_APPLICABLE],
    ["names SelectPreview", state, { widget: "SelectPreview" }, NOT_APPLICABLE],
    ["names no widget in print", state, { print: true }, NOT_APPLICABLE],
    [
      "names no widget on a list of enum values",
      { type: "array", items: { type: "string", enum: ["a", "b"] } },
      {},
      NOT_APPLICABLE,
    ],
  ])("ranks a control that %s", (_, fieldSchema, options, rank) => {
    expect(rankFor(uswdsSelectControlTester, fieldSchema, options)).toBe(rank);
  });
});
