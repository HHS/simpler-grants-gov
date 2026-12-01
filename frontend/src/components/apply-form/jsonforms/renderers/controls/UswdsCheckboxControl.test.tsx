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
import UswdsCheckboxControl, {
  uswdsCheckboxControlTester,
} from "./UswdsCheckboxControl";

const agrees: JsonSchema = { type: "boolean", title: "I agree" };

const fields: [string, Field][] = [
  ["a checked field", { schema: agrees, data: true }],
  ["an unchecked field", { schema: agrees }],
  ["a field the layout labels", { schema: agrees, label: "I accept" }],
  [
    "a field the layout describes",
    {
      schema: { ...agrees, description: "From the schema." },
      description: "From the layout.",
    },
  ],
  [
    "a described field",
    { schema: { ...agrees, description: "Read the terms first." } },
  ],
  ["a required field", { schema: agrees, required: true }],
  ["a field with a warning", { schema: agrees, warning: "Check the box" }],
  ["a disabled field", { schema: agrees, data: true, disabled: true }],
];

describe("UswdsCheckboxControl", () => {
  it.each(fields)("renders the SGG checkbox's markup for %s", (_, field) => {
    expect(markup(renderNative(UswdsCheckboxControl, field))).toEqual(
      markup(renderSgg(field)),
    );
  });

  it.each(fields)(
    "submits what the SGG checkbox submits for %s",
    (_, field) => {
      expect(submitted(renderNative(UswdsCheckboxControl, field))).toEqual(
        submitted(renderSgg(field)),
      );
    },
  );

  it("gives a checked answer the type the save action gives it", async () => {
    const { emitted, saved } = await changeAndSave(
      UswdsCheckboxControl,
      { schema: agrees },
      () => fireEvent.click(screen.getByRole("checkbox")),
    );

    expect(emitted).toEqual(saved);
    expect(emitted).toBe(true);
  });

  it("keeps false for an unchecked checkbox, which the save action leaves out", async () => {
    const { emitted, saved } = await changeAndSave(
      UswdsCheckboxControl,
      { schema: agrees, data: true },
      () => fireEvent.click(screen.getByRole("checkbox")),
    );

    expect(emitted).toBe(false);
    expect(saved).toBeUndefined();
  });

  it("keeps the answer when the page's form resets after a save", async () => {
    renderNative(UswdsCheckboxControl, { schema: agrees });
    fireEvent.click(screen.getByRole("checkbox"));

    // React 19 resets the page's form after each save.
    act(() => {
      screen.getByRole<HTMLInputElement>("checkbox").form?.reset();
    });

    await waitFor(() => expect(screen.getByRole("checkbox")).toBeChecked());
  });
});

describe("uswdsCheckboxControlTester", () => {
  it.each<[string, JsonSchema, { widget?: string; print?: boolean }, number]>([
    ["names no widget", agrees, {}, RANK.DEFAULT],
    ["names Checkbox", agrees, { widget: "Checkbox" }, RANK.DEFAULT],
    [
      "names Checkbox on a text field",
      { type: "string" },
      { widget: "Checkbox" },
      RANK.DEFAULT,
    ],
    ["names no widget on a text field", { type: "string" }, {}, NOT_APPLICABLE],
    ["names another widget", agrees, { widget: "Radio" }, NOT_APPLICABLE],
    [
      "pins the SGG checkbox",
      agrees,
      { widget: "LegacyCheckbox" },
      NOT_APPLICABLE,
    ],
    [
      "names CheckboxPreview",
      agrees,
      { widget: "CheckboxPreview" },
      NOT_APPLICABLE,
    ],
    ["names no widget in print", agrees, { print: true }, NOT_APPLICABLE],
    [
      "names Checkbox on an object",
      { type: "object", properties: {} },
      { widget: "Checkbox" },
      NOT_APPLICABLE,
    ],
  ])("ranks a control that %s", (_, fieldSchema, options, rank) => {
    expect(rankFor(uswdsCheckboxControlTester, fieldSchema, options)).toBe(
      rank,
    );
  });
});
