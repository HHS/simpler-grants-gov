import type { JsonSchema, UISchemaElement } from "@jsonforms/core";
import type { RJSFSchema } from "@rjsf/utils";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { UiSchema } from "src/types/applyForm/types";
import { addPrintWidgetToFields } from "src/utils/applyForm/applyFormUtils";

import { FormFields } from "src/components/apply-form/FormFields";
import { JsonFormsFields } from "src/components/apply-form/jsonforms";

/*
  Markup parity: a control drawn by SggWidgetControl renders the same HTML the SGG renderer
  renders for the same field, so a form looks and saves the same whichever renderer it uses.
*/

const schema = {
  type: "object",
  required: ["title", "applicant"],
  properties: {
    title: { type: "string", title: "Project Title", maxLength: 60 },
    summary: { type: "string", title: "Summary", maxLength: 1000 },
    budget: { type: "number", title: "Budget" },
    kind: { type: "string", title: "Kind", enum: ["New", "Renewal"] },
    state: { type: "string", title: "State", enum: ["VA", "MD"] },
    agrees: { type: "boolean", title: "I agree" },
    applicant: {
      type: "object",
      required: ["state"],
      properties: {
        state: { type: "string", title: "State", maxLength: 2 },
        fax: { type: "string", title: "Fax", maxLength: 20 },
      },
    },
  },
};

const data = {
  title: "Saved title",
  summary: "A summary",
  budget: 1200,
  kind: "Renewal",
  state: "MD",
  agrees: true,
  applicant: { state: "VA" },
};

const sggUiSchema: UiSchema = [
  { type: "field", definition: "/properties/title" },
  {
    type: "field",
    definition: "/properties/summary",
    schema: { title: "Project summary" },
  },
  { type: "field", definition: "/properties/budget" },
  { type: "field", definition: "/properties/kind", widget: "Radio" },
  { type: "field", definition: "/properties/state" },
  { type: "field", definition: "/properties/agrees" },
  { type: "null", definition: "/properties/applicant/properties/state" },
  { type: "field", definition: "/properties/applicant/properties/fax" },
];

const jsonFormsUiSchema = {
  type: "VerticalLayout",
  elements: [
    { type: "Control", scope: "#/properties/title" },
    {
      type: "Control",
      scope: "#/properties/summary",
      label: "Project summary",
    },
    { type: "Control", scope: "#/properties/budget" },
    {
      type: "Control",
      scope: "#/properties/kind",
      options: { widget: "Radio" },
    },
    { type: "Control", scope: "#/properties/state" },
    { type: "Control", scope: "#/properties/agrees" },
    {
      type: "Control",
      scope: "#/properties/applicant/properties/state",
      options: { readonly: true },
    },
    { type: "Control", scope: "#/properties/applicant/properties/fax" },
  ],
} as UISchemaElement;

const sggHtml = () =>
  render(
    <FormFields
      errors={null}
      formData={data}
      schema={schema as RJSFSchema}
      uiSchema={sggUiSchema}
    />,
  ).container.innerHTML;

const jsonFormsHtml = () =>
  render(
    <JsonFormsFields
      schema={schema as JsonSchema}
      uischema={jsonFormsUiSchema}
      data={data}
      warnings={[]}
    />,
  ).container.innerHTML;

describe("SggWidgetControl", () => {
  it("renders the same markup as the SGG renderer for the same fields", () => {
    // Controlled inputs keep their value as a DOM property rather than an attribute: an empty
    // input gets value="", and a select marks its option selected without the attribute.
    // Both submit the same answer, so compare the markup without them. Also leave out the
    // empty `options` attribute the SGG select leaks, which the native select doesn't copy.
    const normalize = (html: string) =>
      html
        .replace(/(<input[^>]*) value=""/g, "$1")
        .replaceAll(' selected=""', "")
        .replaceAll(' options=""', "");

    expect(normalize(jsonFormsHtml())).toEqual(normalize(sggHtml()));
  });

  it("renders the same print markup as the SGG renderer, with read-only fields disabled", () => {
    const sggPrintHtml = render(
      <FormFields
        errors={null}
        formData={data}
        schema={schema as RJSFSchema}
        uiSchema={addPrintWidgetToFields(sggUiSchema)}
        isFormLocked
      />,
    ).container.innerHTML;
    const jsonFormsPrintHtml = render(
      <JsonFormsFields
        schema={schema as JsonSchema}
        uischema={jsonFormsUiSchema}
        data={data}
        warnings={[]}
        readonly
        config={{ print: true }}
      />,
    ).container.innerHTML;

    expect(jsonFormsPrintHtml).toEqual(sggPrintHtml);
  });

  it("selects the saved answer in a controlled select", () => {
    render(
      <JsonFormsFields
        schema={schema as JsonSchema}
        uischema={jsonFormsUiSchema}
        data={data}
        warnings={[]}
      />,
    );

    expect(screen.getByTestId("Select")).toHaveValue("MD");
  });

  it("keeps a select's answer when the page's form resets after a save", async () => {
    render(
      <form>
        <JsonFormsFields
          schema={{
            type: "object",
            properties: {
              color: { type: "string", title: "Color", enum: ["red", "blue"] },
            },
          }}
          uischema={{
            type: "Control",
            scope: "#/properties/color",
            options: { widget: "LegacySelect" },
          }}
          data={{ color: "red" }}
          warnings={[]}
        />
      </form>,
    );
    fireEvent.change(screen.getByTestId("Select"), {
      target: { value: "blue" },
    });

    // React 19 resets the page's form after each save.
    act(() => {
      screen.getByTestId<HTMLSelectElement>("Select").form?.reset();
    });

    await waitFor(() =>
      expect(screen.getByTestId("Select")).toHaveValue("blue"),
    );
  });

  it("renders a control on an object as the object's fields, named by their paths", () => {
    render(
      <JsonFormsFields
        schema={schema as JsonSchema}
        uischema={{ type: "Control", scope: "#/properties/applicant" }}
        data={data}
        warnings={[]}
      />,
    );

    expect(screen.getByTestId("applicant--state")).toHaveAttribute(
      "name",
      "applicant--state",
    );
    expect(screen.getByTestId("applicant--state")).toBeRequired();
    expect(screen.getByTestId("applicant--fax")).not.toBeRequired();
  });

  it("shows the answer JSON Forms holds as the applicant types", () => {
    render(
      <JsonFormsFields
        schema={schema as JsonSchema}
        uischema={jsonFormsUiSchema}
        data={data}
        warnings={[]}
      />,
    );
    const budget = screen.getByTestId("budget");

    fireEvent.change(budget, { target: { value: "1500.5" } });

    expect(budget).toHaveValue(1500.5);
  });
});
