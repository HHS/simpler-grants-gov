import type { JsonSchema, UISchemaElement } from "@jsonforms/core";
import type { RJSFSchema } from "@rjsf/utils";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { shapeFormData } from "src/utils/applyForm/applyFormUtils";

import { useState } from "react";

import {
  JsonFormsFields,
  type ApiWarning,
  type JsonFormsFieldsProps,
} from "src/components/apply-form/jsonforms";

// A list with a rule, a labeled group and a nested list in each entry, and a list inside an
// object: one example of each place a list can appear.
const schema: RJSFSchema = {
  type: "object",
  properties: {
    people: {
      type: "array",
      title: "Person",
      items: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string", title: "Name" },
          has_email: { type: "string", title: "Has Email" },
          email: { type: "string", title: "Email" },
          phones: {
            type: "array",
            title: "Phone",
            items: {
              type: "object",
              properties: { number: { type: "string", title: "Number" } },
            },
          },
        },
      },
    },
    budget: {
      type: "object",
      properties: {
        line_items: {
          type: "array",
          title: "Line Item",
          items: {
            type: "object",
            properties: { amount: { type: "string", title: "Amount" } },
          },
        },
      },
    },
  },
};

const uiSchema = {
  type: "VerticalLayout",
  elements: [
    {
      type: "Control",
      scope: "#/properties/people",
      options: {
        detail: {
          type: "VerticalLayout",
          elements: [
            { type: "Control", scope: "#/properties/name" },
            {
              type: "Group",
              label: "Contact",
              elements: [
                { type: "Control", scope: "#/properties/has_email" },
                {
                  type: "Control",
                  scope: "#/properties/email",
                  rule: {
                    effect: "ENABLE",
                    condition: {
                      scope: "#/properties/has_email",
                      schema: { const: "yes" },
                    },
                  },
                },
              ],
            },
            { type: "Control", scope: "#/properties/phones" },
          ],
        },
      },
    },
    { type: "Control", scope: "#/properties/budget/properties/line_items" },
  ],
} as UISchemaElement;

const savedData = {
  people: [
    { name: "Ada", has_email: "yes", phones: [{ number: "555-0100" }] },
    { name: "Grace", phones: [{ number: "555-0200" }, { number: "555-0201" }] },
  ],
  budget: { line_items: [{ amount: "10.00" }] },
};

const renderForm = (props: Partial<JsonFormsFieldsProps> = {}) =>
  render(
    <form data-testid="form">
      <JsonFormsFields
        schema={schema as JsonSchema}
        uischema={uiSchema}
        data={savedData}
        warnings={[]}
        {...props}
      />
    </form>,
  );

describe("UswdsArrayLayout", () => {
  it("names each field with every list index on its path, so the save action reads it back", () => {
    renderForm();

    expect(screen.getByTestId("people[1]--name")).toHaveValue("Grace");
    expect(screen.getByTestId("people[1]--phones[1]--number")).toHaveValue(
      "555-0201",
    );
    expect(screen.getByTestId("budget--line_items[0]--amount")).toHaveValue(
      "10.00",
    );

    const form = screen.getByTestId<HTMLFormElement>("form");
    expect(shapeFormData(new FormData(form), schema)).toMatchObject(savedData);
  });

  it("titles a list and its entries with the control's label over the schema's title", () => {
    renderForm({
      uischema: {
        type: "VerticalLayout",
        elements: [
          {
            type: "Control",
            scope: "#/properties/people",
            label: "Key Contact",
          },
        ],
      } as UISchemaElement,
    });

    expect(
      screen.getByRole("heading", { name: "Key Contact" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Key Contact 1" }),
    ).toBeInTheDocument();
  });

  it("heads a list one level below its section, and each entry one level below the list", () => {
    render(
      <JsonFormsFields
        schema={schema as JsonSchema}
        data={savedData}
        warnings={[]}
        uischema={{
          type: "VerticalLayout",
          elements: [
            {
              type: "Group",
              label: "Key People",
              elements: [
                (uiSchema as { elements: UISchemaElement[] }).elements[0],
              ],
            },
          ],
        }}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 4, name: "Key People" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 5, name: "Person" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 6, name: "Person 1" }),
    ).toBeInTheDocument();
    // HTML stops at h6, so deeper headings use aria-level.
    expect(
      screen.getAllByRole("heading", { level: 7, name: "Phone" }),
    ).toHaveLength(2);
    expect(
      screen.getAllByRole("heading", { level: 8, name: "Phone 1" }),
    ).toHaveLength(2);
  });

  it("applies a rule inside an entry to that entry", () => {
    renderForm();

    expect(screen.getByTestId("people[0]--email")).toBeEnabled();
    expect(screen.getByTestId("people[1]--email")).toBeDisabled();
  });

  it("re-evaluates a rule inside an entry when an answer in that entry changes", () => {
    renderForm();
    expect(screen.getByTestId("people[1]--email")).toBeDisabled();

    fireEvent.change(screen.getByTestId("people[1]--has_email"), {
      target: { value: "yes" },
    });

    expect(screen.getByTestId("people[1]--email")).toBeEnabled();
    expect(screen.getByTestId("people[0]--email")).toBeEnabled();
  });

  it("marks a field required by its entry's schema", () => {
    renderForm();

    expect(screen.getByTestId("people[0]--name")).toBeRequired();
    expect(screen.getByTestId("people[0]--email")).not.toBeRequired();
  });

  it("renders a labeled group in an entry as a sub-section without a section id", () => {
    renderForm();

    const contacts = screen.getAllByRole("group", { name: "Contact" });
    expect(contacts).toHaveLength(2);
    contacts.forEach((contact) => expect(contact).not.toHaveAttribute("id"));
  });

  it("shows a warning on the field in the entry it was reported for", () => {
    renderForm({
      warnings: [
        { field: "$.people[1].phones[0].number", message: "Number is invalid" },
      ],
    });

    expect(screen.getAllByText("Number is invalid")).toHaveLength(1);
  });

  it("adds and deletes entries, renaming the fields after a deleted one", () => {
    renderForm();
    const people = screen.getByLabelText("Person");

    fireEvent.click(
      within(people).getByRole("button", { name: "deleteEntry Person 1" }),
    );
    expect(screen.getByTestId("people[0]--name")).toHaveValue("Grace");
    expect(screen.queryByTestId("people[1]--name")).not.toBeInTheDocument();

    const addButtons = within(people).getAllByRole("button", {
      name: /addEntry/,
    });
    fireEvent.click(addButtons[addButtons.length - 1]);
    expect(screen.getByTestId("people[1]--name")).toHaveValue("");
  });

  it("tells the page which entry was deleted, in the warnings' path format", () => {
    const onListEntryRemove = jest.fn();
    renderForm({ onListEntryRemove });

    fireEvent.click(
      within(screen.getByLabelText("Person")).getByRole("button", {
        name: "deleteEntry Person 2",
      }),
    );

    expect(onListEntryRemove).toHaveBeenCalledWith("$.people", 1);
  });

  it("keeps unsaved answers when deleting an entry moves the page's warnings up", () => {
    // Like the page: on a delete, move later entries' warnings up and keep the saved data.
    const Page = () => {
      const [warnings, setWarnings] = useState<ApiWarning[]>([
        { field: "$.people[1].email", message: "Enter an email" },
      ]);
      return (
        <JsonFormsFields
          schema={schema as JsonSchema}
          uischema={uiSchema}
          data={savedData}
          warnings={warnings}
          onListEntryRemove={() =>
            setWarnings([
              { field: "$.people[0].email", message: "Enter an email" },
            ])
          }
        />
      );
    };
    render(<Page />);
    fireEvent.change(screen.getByTestId("people[1]--name"), {
      target: { value: "Grace Hopper" },
    });

    fireEvent.click(
      within(screen.getByLabelText("Person")).getByRole("button", {
        name: "deleteEntry Person 1",
      }),
    );

    expect(screen.getByTestId("people[0]--name")).toHaveValue("Grace Hopper");
    expect(screen.queryByTestId("people[1]--name")).not.toBeInTheDocument();
    expect(screen.getByText("Enter an email")).toBeInTheDocument();
  });

  it("shows a warning on the list above its entries", () => {
    renderForm({
      warnings: [
        {
          field: "$.people",
          message: "too short",
          formatted: "Add at least 3 people",
        },
      ],
    });

    expect(
      within(screen.getByLabelText("Person")).getByText(
        "Add at least 3 people",
      ),
    ).toBeInTheDocument();
  });

  it("hides the add and delete buttons when printing", () => {
    renderForm({ readonly: true, config: { print: true } });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("disables the add and delete buttons when the form is read-only", () => {
    renderForm({ readonly: true });

    screen
      .getAllByRole("button")
      .forEach((button) => expect(button).toBeDisabled());
  });
});

describe("UswdsArrayLayout with a list of plain values", () => {
  const valuesSchema: RJSFSchema = {
    type: "object",
    properties: {
      places: {
        type: "array",
        title: "Place of Performance",
        maxItems: 3,
        items: { type: "string", maxLength: 50 },
      },
      project: {
        type: "object",
        properties: {
          codes: {
            type: "array",
            title: "Code",
            items: { type: "integer", title: "Project Code" },
          },
        },
      },
    },
  };

  const valuesUiSchema = {
    type: "VerticalLayout",
    elements: [
      { type: "Control", scope: "#/properties/places" },
      { type: "Control", scope: "#/properties/project/properties/codes" },
    ],
  } as UISchemaElement;

  const valuesData = {
    places: ["Washington, DC", "Denver, CO"],
    project: { codes: [7] },
  };

  const renderValues = (warnings: ApiWarning[] = []) =>
    render(
      <form data-testid="form">
        <JsonFormsFields
          schema={valuesSchema as JsonSchema}
          uischema={valuesUiSchema}
          data={valuesData}
          warnings={warnings}
        />
      </form>,
    );

  it("renders one input per entry, named with the entry's index, so the save action reads it back", () => {
    renderValues();

    expect(screen.getByTestId("places[0]")).toHaveValue("Washington, DC");
    expect(screen.getByTestId("places[1]")).toHaveValue("Denver, CO");
    expect(screen.getByTestId("project--codes[0]")).toHaveValue(7);

    const form = screen.getByTestId<HTMLFormElement>("form");
    expect(shapeFormData(new FormData(form), valuesSchema)).toMatchObject(
      valuesData,
    );
  });

  it("labels each entry's input with the item schema's title, or the list's title when the item schema has none", () => {
    renderValues();

    expect(
      screen.getAllByRole("textbox", { name: /Place of Performance/ }),
    ).toHaveLength(2);
    expect(
      screen.getByRole("spinbutton", { name: /Project Code/ }),
    ).toBeInTheDocument();
  });

  it("heads each entry one level below the list, and has the entry's heading describe its input", () => {
    renderValues();

    expect(
      screen.getByRole("heading", { level: 4, name: "Place of Performance" }),
    ).toBeInTheDocument();
    const heading = screen.getByRole("heading", {
      level: 5,
      name: "Place of Performance 2",
    });
    expect(screen.getByTestId("places[1]")).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining(heading.id),
    );
  });

  it("shows a warning on the entry it was reported for", () => {
    renderValues([{ field: "$.places[1]", message: "Place is too long" }]);

    expect(screen.getAllByText("Place is too long")).toHaveLength(1);
  });

  it("adds and deletes entries, renaming the inputs after a deleted one", () => {
    renderValues();
    const places = screen.getByLabelText("Place of Performance");

    fireEvent.click(
      within(places).getByRole("button", {
        name: "deleteEntry Place of Performance 1",
      }),
    );
    expect(screen.getByTestId("places[0]")).toHaveValue("Denver, CO");
    expect(screen.queryByTestId("places[1]")).not.toBeInTheDocument();

    fireEvent.click(within(places).getByRole("button", { name: /addEntry/ }));
    expect(screen.getByTestId("places[1]")).toHaveValue("");
  });

  it("leaves a blank entry blank when the applicant types in the entry after it", () => {
    render(
      <JsonFormsFields
        schema={valuesSchema as JsonSchema}
        uischema={valuesUiSchema}
        data={{}}
        warnings={[]}
      />,
    );
    const places = screen.getByLabelText("Place of Performance");
    const add = within(places).getByRole("button", { name: /addEntry/ });
    fireEvent.click(add);
    fireEvent.click(add);

    fireEvent.change(screen.getByTestId("places[1]"), {
      target: { value: "Boston" },
    });

    expect(screen.getByTestId("places[0]")).toHaveValue("");
    expect(screen.getByTestId("places[1]")).toHaveValue("Boston");
  });

  it("leaves a list of enum values to the SGG multi-select widget", () => {
    render(
      <JsonFormsFields
        data={{}}
        warnings={[]}
        schema={{
          type: "object",
          properties: {
            picks: {
              type: "array",
              title: "Pick",
              items: { type: "string", enum: ["a", "b"] },
            },
          },
        }}
        uischema={{
          type: "VerticalLayout",
          elements: [{ type: "Control", scope: "#/properties/picks" }],
        }}
      />,
    );

    expect(screen.getByRole("combobox")).toBeInTheDocument();
    expect(screen.queryByText("addEntry")).not.toBeInTheDocument();
  });
});

describe("UswdsArrayLayout's entry count hints", () => {
  const countSchema = {
    type: "object",
    properties: {
      sites: {
        type: "array",
        title: "Site",
        minItems: 1,
        maxItems: 2,
        items: {
          type: "object",
          properties: { city: { type: "string", title: "City" } },
        },
      },
    },
  } as JsonSchema;

  it("shows FieldListWidget's hints at the minimum and maximum entry counts", () => {
    render(
      <JsonFormsFields
        schema={countSchema}
        uischema={{
          type: "VerticalLayout",
          elements: [{ type: "Control", scope: "#/properties/sites" }],
        }}
        data={{}}
        warnings={[]}
      />,
    );

    expect(
      screen.getByText("Would you like to delete this field?"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("There is a minimum count of 1."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Do you have another entry to add?"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/maximum count/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /addEntry/ }));

    expect(
      screen.queryByText("There is a minimum count of 1."),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("You have reached the maximum count of 2 entries."),
    ).toBeInTheDocument();
  });
});
