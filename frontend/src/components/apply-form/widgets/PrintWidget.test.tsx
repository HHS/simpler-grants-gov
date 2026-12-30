import { RJSFSchema } from "@rjsf/utils";
import { render, screen } from "@testing-library/react";

import PrintWidget from "src/components/apply-form/widgets/PrintWidget";

describe("PrintWidget", () => {
  const defaultProps = {
    id: "test-field",
    required: false,
    schema: {
      title: "Test Field",
      type: "string" as const,
    },
    value: "Test Value",
    rawErrors: [],
    formClassName: "test-form-class",
    inputClassName: "test-input-class",
    placeholder: "",
    readOnly: false,
    disabled: false,
    autofocus: false,
    label: "Test Label",
    hideLabel: false,
    hideError: false,
  };

  const warnSpy = jest
    .spyOn(console, "warn")
    .mockImplementation(() => undefined);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    warnSpy.mockRestore();
  });

  it("renders with basic props", () => {
    render(<PrintWidget {...defaultProps} />);

    expect(screen.getByText("Test Field")).toBeInTheDocument();
    expect(screen.getByText("Test Value")).toBeInTheDocument();
    expect(screen.getByTestId("test-field")).toBeInTheDocument();
  });

  it("displays the field title from schema", () => {
    const props = {
      ...defaultProps,
      schema: {
        ...defaultProps.schema,
        title: "Custom Field Title",
      },
    };

    render(<PrintWidget {...props} />);

    expect(screen.getByText("Custom Field Title")).toBeInTheDocument();
  });

  it("displays the field value", () => {
    const props = {
      ...defaultProps,
      value: "Custom Test Value",
    };

    render(<PrintWidget {...props} />);

    expect(screen.getByText("Custom Test Value")).toBeInTheDocument();
  });

  it("does not display field descriptions by default", () => {
    const description = "This description should remain webform-only.";
    const props = {
      ...defaultProps,
      schema: { ...defaultProps.schema, description },
    };

    render(<PrintWidget {...props} />);

    expect(screen.queryByText(description)).not.toBeInTheDocument();
  });

  it("displays an opted-in field description once between the title and value", () => {
    const description =
      "** The list of certifications and assurances. By signing this application, I certify the statements are true.";
    const props = {
      ...defaultProps,
      schema: {
        ...defaultProps.schema,
        title: "** I Agree",
        description,
      },
      uiSchemaField: {
        type: "field" as const,
        definition: "/properties/application_certification" as const,
        printDescription: true,
      },
      value: true,
    };

    render(<PrintWidget {...props} />);

    expect(screen.getByText("** I Agree")).toBeInTheDocument();
    expect(screen.getAllByText(description)).toHaveLength(1);
    expect(screen.getByText(description)).toHaveTextContent(
      /^\*\* The list of certifications.*By signing this application/,
    );
    expect(screen.getByText("Yes")).toBeInTheDocument();
  });

  it("displays empty string when value is null", () => {
    const propsWithNull = { ...defaultProps, value: null as unknown as string };

    render(<PrintWidget {...propsWithNull} />);

    expect(screen.getByTestId("test-field")).toHaveTextContent("");
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("displays empty string when value is undefined", () => {
    const propsWithUndefined = {
      ...defaultProps,
      value: undefined as unknown as string,
    };

    render(<PrintWidget {...propsWithUndefined} />);

    expect(screen.getByTestId("test-field")).toHaveTextContent("");
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("does not show required indicator when field is not required", () => {
    const props = { ...defaultProps, required: false };

    render(<PrintWidget {...props} />);

    expect(screen.queryByText("*")).not.toBeInTheDocument();
  });

  it("does not display errors when rawErrors is empty", () => {
    const props = { ...defaultProps, rawErrors: [] };

    render(<PrintWidget {...props} />);

    expect(
      screen.queryByTestId("field-errors-test-field"),
    ).not.toBeInTheDocument();
  });

  it("applies custom CSS classes", () => {
    const props = {
      ...defaultProps,
      formClassName: "custom-form-class",
      inputClassName: "custom-input-class",
    };

    render(<PrintWidget {...props} />);

    const inputElement = screen.getByTestId("test-field");
    expect(inputElement).toHaveClass("custom-input-class");
  });

  it("sets correct HTML attributes", () => {
    render(<PrintWidget {...defaultProps} />);

    const fieldElement = screen.getByTestId("test-field");
    expect(fieldElement).toHaveAttribute("id", "test-field");
    expect(fieldElement).toHaveAttribute("data-testid", "test-field");
  });

  it("keeps line breaks in multi-line text", () => {
    const props = { ...defaultProps, value: "First line\nSecond line" };

    render(<PrintWidget {...props} />);

    const fieldElement = screen.getByTestId("test-field");
    expect(fieldElement).toHaveClass("text-pre-wrap");
    expect(fieldElement).toHaveTextContent("First line\nSecond line", {
      normalizeWhitespace: false,
    });
  });

  it("handles numeric values by converting to string", () => {
    const props = { ...defaultProps, value: 12345 };

    render(<PrintWidget {...props} />);

    expect(screen.getByText("12345")).toBeInTheDocument();
  });

  it("renders 'Yes' for boolean true", () => {
    const props = { ...defaultProps, value: true };

    render(<PrintWidget {...props} />);

    expect(screen.getByText("Yes")).toBeInTheDocument();
  });

  it("renders 'No' for boolean false", () => {
    const props = { ...defaultProps, value: false };

    render(<PrintWidget {...props} />);

    expect(screen.getByText("No")).toBeInTheDocument();
  });

  it("handles array values by joining defined items with ', '", () => {
    const props = {
      ...defaultProps,
      value: ["A", null, "B", undefined, "C"] as string[],
    };

    render(<PrintWidget {...props} />);

    expect(screen.getByText("A, B, C")).toBeInTheDocument();
  });

  it("handles object values by JSON-stringifying and console warns", () => {
    const obj = { a: 1, b: "x" };
    const props = { ...defaultProps, value: obj };

    render(<PrintWidget {...props} />);

    expect(screen.getByText(JSON.stringify(obj))).toBeInTheDocument();
    expect(warnSpy).toHaveBeenCalled();
  });

  it("renders with minimal props", () => {
    const minimalProps = {
      id: "minimal",
      schema: { title: "Minimal" } as RJSFSchema,
      value: "Value",
    };

    render(<PrintWidget {...minimalProps} />);

    expect(screen.getByText("Minimal")).toBeInTheDocument();
    expect(screen.getByText("Value")).toBeInTheDocument();
  });
});
