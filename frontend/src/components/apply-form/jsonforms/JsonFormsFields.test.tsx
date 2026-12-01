import {
  rankWith,
  uiTypeIs,
  type JsonFormsRendererRegistryEntry,
  type JsonSchema,
  type UISchemaElement,
} from "@jsonforms/core";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import {
  defaultRenderers,
  JsonFormsFields,
  RANK,
  type JsonFormsFieldsProps,
} from "src/components/apply-form/jsonforms";

const schema: JsonSchema = {
  type: "object",
  required: ["title"],
  properties: {
    title: { type: "string", title: "Project Title", maxLength: 60 },
    has_partner: { type: "string", title: "Has Partner", maxLength: 10 },
    partner_name: { type: "string", title: "Partner Name", maxLength: 60 },
  },
};

const uischema = {
  type: "Group",
  label: "The Form",
  elements: [
    {
      type: "Group",
      label: "Project Details",
      elements: [
        { type: "Control", scope: "#/properties/title" },
        { type: "Control", scope: "#/properties/has_partner" },
        {
          type: "Control",
          scope: "#/properties/partner_name",
          rule: {
            effect: "ENABLE",
            condition: {
              scope: "#/properties/has_partner",
              schema: { const: "yes" },
            },
          },
        },
      ],
    },
  ],
} as UISchemaElement;

const renderFields = (props: Partial<JsonFormsFieldsProps> = {}) =>
  render(
    <form>
      <JsonFormsFields
        schema={schema}
        uischema={uischema}
        data={{}}
        warnings={[]}
        {...props}
      />
    </form>,
  );

describe("JsonFormsFields", () => {
  it("renders each control with the widget and field name the SGG renderer would use", () => {
    renderFields({ data: { title: "Saved title" } });

    const title = screen.getByTestId("title");
    expect(title).toHaveAttribute("name", "title");
    expect(title).toHaveValue("Saved title");
    expect(title).toBeRequired();
  });

  it("labels and describes a field with the control's label and description over the schema's", () => {
    renderFields({
      uischema: {
        type: "VerticalLayout",
        elements: [
          {
            type: "Control",
            scope: "#/properties/title",
            label: "Title of the Project",
            options: { description: "Use the title on the cover page." },
          },
        ],
      } as UISchemaElement,
    });

    expect(screen.getByText("Title of the Project")).toBeInTheDocument();
    expect(screen.queryByText("Project Title")).not.toBeInTheDocument();
    expect(
      screen.getByText("Use the title on the cover page."),
    ).toBeInTheDocument();
  });

  it("wraps a labeled group in the section fieldset the nav links to", () => {
    renderFields();

    const section = screen.getByRole("group");
    expect(section).toHaveAttribute("id", "form-section-project-details");
    expect(within(section).getByText("Project Details")).toBeInTheDocument();
    expect(screen.queryByText("The Form")).not.toBeInTheDocument();
  });

  it("renders a section with no fields as its formatted description", () => {
    renderFields({
      uischema: {
        type: "Group",
        label: "The Form",
        elements: [
          {
            type: "Group",
            label: "Assurances",
            elements: [],
            options: {
              description:
                "I certify that the applicant:\n\n1. Has the legal authority to apply.\n\n2. Will give the agency access.",
            },
          },
        ],
      } as UISchemaElement,
    });

    const section = screen.getByRole("group");
    expect(section).toHaveAttribute("id", "form-section-assurances");
    expect(
      within(section).getByText("I certify that the applicant:"),
    ).toBeInTheDocument();
    expect(within(section).getAllByRole("listitem")).toHaveLength(2);
  });

  it("evaluates rules against the saved data", () => {
    renderFields({ data: { has_partner: "yes" } });

    expect(screen.getByTestId("partner_name")).toBeEnabled();
  });

  it("re-evaluates rules as the applicant types", () => {
    renderFields();
    expect(screen.getByTestId("partner_name")).toBeDisabled();

    fireEvent.change(screen.getByTestId("has_partner"), {
      target: { value: "yes" },
    });

    expect(screen.getByTestId("partner_name")).toBeEnabled();
  });

  it("reports the applicant's changes, but not the data it loads with", async () => {
    const onChange = jest.fn();
    renderFields({ data: { title: "Saved title" }, onChange });

    fireEvent.change(screen.getByTestId("title"), {
      target: { value: "New title" },
    });

    // JSON Forms debounces onChange.
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({ data: { title: "New title" } }),
    );
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("keeps the applicant's answers when the page passes an equal list of warnings", () => {
    const data = {};
    const { rerender } = renderFields({ data });
    fireEvent.change(screen.getByTestId("title"), {
      target: { value: "New title" },
    });

    // The page re-renders with a new, empty list of warnings when the form becomes dirty.
    rerender(
      <form>
        <JsonFormsFields
          schema={schema}
          uischema={uischema}
          data={data}
          warnings={[]}
        />
      </form>,
    );

    expect(screen.getByTestId("title")).toHaveValue("New title");
  });

  it("keeps the applicant's answers when the page passes different warnings", () => {
    const data = {};
    const { rerender } = renderFields({ data });
    fireEvent.change(screen.getByTestId("title"), {
      target: { value: "New title" },
    });

    // The page moves warnings up when a list entry is deleted, without new data.
    rerender(
      <form>
        <JsonFormsFields
          schema={schema}
          uischema={uischema}
          data={data}
          warnings={[{ field: "$.partner_name", message: "Enter a name" }]}
        />
      </form>,
    );

    expect(screen.getByTestId("title")).toHaveValue("New title");
    expect(screen.getByText("Enter a name")).toBeInTheDocument();
  });

  it("replaces the applicant's answers when the page passes new data", () => {
    const { rerender } = renderFields({ data: {} });
    fireEvent.change(screen.getByTestId("title"), {
      target: { value: "New title" },
    });

    rerender(
      <form>
        <JsonFormsFields
          schema={schema}
          uischema={uischema}
          data={{ title: "Saved title" }}
          warnings={[]}
        />
      </form>,
    );

    expect(screen.getByTestId("title")).toHaveValue("Saved title");
  });

  it("shows a warning about a missing object on the required field the page matched it to", () => {
    render(
      <form>
        <JsonFormsFields
          schema={{
            type: "object",
            properties: {
              applicant: {
                type: "object",
                required: ["first_name"],
                properties: {
                  first_name: { type: "string", title: "First Name" },
                },
              },
            },
          }}
          uischema={{
            type: "Control",
            scope: "#/properties/applicant/properties/first_name",
          }}
          data={{}}
          warnings={[
            {
              field: "$.applicant",
              message: "'applicant' is a required property",
              formatted: "First Name is required",
              definition: "/properties/applicant/properties/first_name",
            },
          ]}
        />
      </form>,
    );

    expect(screen.getByTestId("applicant--first_name")).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining("error-for-applicant--first_name"),
    );
  });

  it("shows each warning on the field at the warning's path", () => {
    renderFields({
      warnings: [
        {
          field: "$.title",
          message: "'title' is a required property",
          formatted: "Project Title is required",
        },
      ],
    });

    expect(screen.getByText("Project Title is required")).toBeInTheDocument();
    expect(screen.getByTestId("title")).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining("error-for-title"),
    );
  });

  it("disables every field when the form is read-only", () => {
    renderFields({ data: { has_partner: "yes" }, readonly: true });

    expect(screen.getByTestId("title")).toBeDisabled();
    expect(screen.getByTestId("partner_name")).toBeDisabled();
  });

  it("uses the print widgets when printing", () => {
    renderFields({
      data: { title: "Saved title" },
      readonly: true,
      config: { print: true },
    });

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText("Saved title")).toBeInTheDocument();
  });

  it("skips a control a widget can't render", () => {
    renderFields({
      schema: {
        type: "object",
        properties: {
          title: { type: "string", title: "Project Title" },
          budget: {
            type: "object",
            properties: {
              line_items: {
                type: "array",
                items: {
                  type: "object",
                  properties: { amount: { type: "string" } },
                },
              },
            },
          },
        },
      },
      uischema: {
        type: "VerticalLayout",
        elements: [
          { type: "Control", scope: "#/properties/title" },
          {
            type: "Control",
            scope: "#/properties/budget/properties/line_items",
          },
        ],
      } as UISchemaElement,
    });

    expect(screen.getByTestId("title")).toBeInTheDocument();
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    expect(screen.queryByText(/No applicable/)).not.toBeInTheDocument();
  });

  it("renders an element with a renderer ranked above the default ones", () => {
    const groups: JsonFormsRendererRegistryEntry[] = [
      {
        tester: rankWith(RANK.OPT_IN, uiTypeIs("Group")),
        renderer: () => <p>Extra group</p>,
      },
    ];
    renderFields({ renderers: [...defaultRenderers, ...groups] });

    expect(screen.getByText("Extra group")).toBeInTheDocument();
    expect(screen.queryByTestId("title")).not.toBeInTheDocument();
  });
});
