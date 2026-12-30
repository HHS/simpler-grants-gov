import type { JsonSchema, UISchemaElement } from "@jsonforms/core";
import { render, screen, within } from "@testing-library/react";

import { JsonFormsFields } from "src/components/apply-form/jsonforms";

const schema: JsonSchema = {
  type: "object",
  properties: { title: { type: "string", title: "Project Title" } },
};

const renderSections = (uischema: UISchemaElement) =>
  render(
    <JsonFormsFields
      schema={schema}
      uischema={uischema}
      data={{}}
      warnings={[]}
    />,
  );

describe("UswdsGroupLayout", () => {
  it("renders a labeled group as a section the form's navigation links to", () => {
    renderSections({
      type: "VerticalLayout",
      elements: [
        {
          type: "Group",
          label: "Project Details",
          elements: [{ type: "Control", scope: "#/properties/title" }],
        },
      ],
    });

    const section = screen.getByRole("group", { name: "Project Details" });
    expect(section).toHaveAttribute("id", "form-section-project-details");
    expect(section).toHaveClass("usa-fieldset");
    expect(
      within(section).getByRole("heading", {
        level: 4,
        name: "Project Details",
      }),
    ).toHaveClass("usa-legend font-sans-lg margin-bottom-05 margin-top-5");
    expect(within(section).getByTestId("title")).toBeInTheDocument();
  });

  it("renders the root group as its elements alone", () => {
    renderSections({
      type: "Group",
      label: "The Form",
      elements: [{ type: "Control", scope: "#/properties/title" }],
    });

    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.queryByText("The Form")).not.toBeInTheDocument();
    expect(screen.getByTestId("title")).toBeInTheDocument();
  });

  it("renders an unlabeled group as its elements alone", () => {
    renderSections({
      type: "VerticalLayout",
      elements: [
        {
          type: "Group",
          elements: [{ type: "Control", scope: "#/properties/title" }],
        },
      ],
    });

    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.getByTestId("title")).toBeInTheDocument();
  });

  it("heads a section inside another section one level below it", () => {
    renderSections({
      type: "Group",
      label: "Project Details",
      elements: [
        {
          type: "Group",
          label: "Budget",
          elements: [{ type: "Group", label: "Line Items", elements: [] }],
        },
      ],
    });

    expect(
      screen.getByRole("heading", { level: 4, name: "Budget" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 5, name: "Line Items" }),
    ).toBeInTheDocument();
  });

  it("renders the section's description as markdown", () => {
    renderSections({
      type: "VerticalLayout",
      elements: [
        {
          type: "Group",
          label: "Assurances",
          elements: [],
          options: { description: "Read the **entire** statement." },
        },
      ],
    });

    expect(screen.getByText("entire").tagName).toBe("STRONG");
  });

  it("hides a section a rule hides", () => {
    renderSections({
      type: "VerticalLayout",
      elements: [
        {
          type: "Group",
          label: "Partner",
          elements: [],
          rule: {
            effect: "HIDE",
            condition: { scope: "#", schema: {} },
          },
        },
      ],
    } as UISchemaElement);

    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });
});
