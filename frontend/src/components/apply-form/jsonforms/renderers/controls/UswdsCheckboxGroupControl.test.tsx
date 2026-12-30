import {
  NOT_APPLICABLE,
  type JsonSchema,
  type JsonSchema7,
} from "@jsonforms/core";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import {
  JsonFormsFields,
  RANK,
  uswdsRenderers,
} from "src/components/apply-form/jsonforms";
import {
  changeAndSave,
  rankFor,
  renderNative,
  renderSgg,
  saved,
  type Field,
} from "./controlParity.test.utils";
import UswdsCheckboxGroupControl, {
  uswdsCheckboxGroupControlTester,
} from "./UswdsCheckboxGroupControl";

const types: JsonSchema7 = {
  type: "array",
  title: "Supplemental types",
  uniqueItems: true,
  items: {
    type: "string",
    enum: ["Tribal College", "School of Forestry", "Other"],
  },
};

const field = (overrides: Partial<Field> = {}): Field => ({
  schema: types,
  widget: "CheckboxGroup",
  ...overrides,
});

const checkbox = (name: string) => screen.getByRole("checkbox", { name });

/** Draw the group with help for one choice in `options.optionDescriptions`. */
const renderWithOptionHelp = () =>
  render(
    <form>
      <JsonFormsFields
        schema={{ type: "object", properties: { field: types } }}
        uischema={{
          type: "VerticalLayout",
          elements: [
            {
              type: "Control",
              scope: "#/properties/field",
              options: {
                widget: "CheckboxGroup",
                optionDescriptions: {
                  "Tribal College": "Other than 1994 land-grant institutions.",
                },
              },
            },
          ],
        }}
        data={{}}
        warnings={[]}
        renderers={uswdsRenderers}
      />
    </form>,
  );

describe("UswdsCheckboxGroupControl", () => {
  it("names the group with its label as the fieldset's legend", () => {
    renderNative(UswdsCheckboxGroupControl, field());

    expect(
      screen.getByRole("group", { name: "Supplemental types" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  });

  it("gives the field's id to the first checkbox and leaves the group unfocusable", () => {
    renderNative(UswdsCheckboxGroupControl, field());

    expect(screen.getByRole("group")).not.toHaveAttribute("tabindex");
    expect(screen.getAllByRole("checkbox")[0]).toHaveAttribute("id", "field");
  });

  it("shows the help for a choice under its checkbox", () => {
    renderWithOptionHelp();

    expect(
      screen.getByText("Other than 1994 land-grant institutions."),
    ).toBeInTheDocument();
  });

  it("leaves `required` off each checkbox", () => {
    renderNative(UswdsCheckboxGroupControl, field({ required: true }));

    screen
      .getAllByRole("checkbox")
      .forEach((input) => expect(input).not.toBeRequired());
  });

  it("describes the group with its warning", () => {
    renderNative(
      UswdsCheckboxGroupControl,
      field({ warning: "Select a supplemental type" }),
    );

    expect(screen.getByRole("group")).toHaveAccessibleDescription(
      /Select a supplemental type/,
    );
  });

  it("disables every checkbox when the field is disabled", () => {
    renderNative(
      UswdsCheckboxGroupControl,
      field({ data: ["Other"], disabled: true }),
    );

    screen
      .getAllByRole("checkbox")
      .forEach((input) => expect(input).toBeDisabled());
  });

  it("saves what the SGG multi-select saves for the same answer", () => {
    const answered = field({ data: ["Tribal College", "Other"] });

    expect(
      saved(answered, renderNative(UswdsCheckboxGroupControl, answered)),
    ).toEqual(
      saved(answered, renderSgg({ ...answered, widget: "MultiSelect" })),
    );
  });

  it("saves the checked choices in the order of the choices", async () => {
    const { emitted, saved } = await changeAndSave(
      UswdsCheckboxGroupControl,
      field({ data: ["Other"] }),
      () => fireEvent.click(checkbox("Tribal College")),
    );

    expect(emitted).toEqual(["Tribal College", "Other"]);
    expect(saved).toEqual(emitted);
  });

  it("emits checked integer choices as integers", async () => {
    const { emitted, saved } = await changeAndSave(
      UswdsCheckboxGroupControl,
      field({
        schema: { type: "array", items: { type: "integer", enum: [1, 2, 3] } },
        data: [2],
      }),
      () => fireEvent.click(checkbox("1")),
    );

    expect(emitted).toEqual([1, 2]);
    expect(saved).toEqual(emitted);
  });

  it("clears the answer when the last checked box is unchecked", async () => {
    const { emitted, saved } = await changeAndSave(
      UswdsCheckboxGroupControl,
      field({ data: ["Other"] }),
      () => fireEvent.click(checkbox("Other")),
    );

    expect(emitted).toBeUndefined();
    expect(saved).toBeUndefined();
  });

  it("keeps the answer when the page's form resets after a save", async () => {
    renderNative(UswdsCheckboxGroupControl, field());
    fireEvent.click(checkbox("School of Forestry"));

    // React 19 resets the page's form after each save.
    act(() => {
      screen
        .getByRole<HTMLInputElement>("checkbox", { name: "School of Forestry" })
        .form?.reset();
    });

    await waitFor(() => expect(checkbox("School of Forestry")).toBeChecked());
  });
});

describe("uswdsCheckboxGroupControlTester", () => {
  it.each<[string, JsonSchema, { widget?: string; print?: boolean }, number]>([
    ["names CheckboxGroup", types, { widget: "CheckboxGroup" }, RANK.DEFAULT],
    ["names no widget", types, {}, NOT_APPLICABLE],
    ["names MultiSelect", types, { widget: "MultiSelect" }, NOT_APPLICABLE],
    [
      "names CheckboxGroup in print",
      types,
      { widget: "CheckboxGroup", print: true },
      NOT_APPLICABLE,
    ],
    [
      "names CheckboxGroup on a list of strings",
      { type: "array", items: { type: "string" } },
      { widget: "CheckboxGroup" },
      NOT_APPLICABLE,
    ],
    [
      "names CheckboxGroup on an enum field",
      { type: "string", enum: ["a", "b"] },
      { widget: "CheckboxGroup" },
      NOT_APPLICABLE,
    ],
  ])("ranks a control that %s", (_, fieldSchema, options, rank) => {
    expect(rankFor(uswdsCheckboxGroupControlTester, fieldSchema, options)).toBe(
      rank,
    );
  });
});
