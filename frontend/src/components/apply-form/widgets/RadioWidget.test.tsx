import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApplyFormMessage } from "src/app/[locale]/(base)/workspace/applications/[applicationId]/form/[appFormId]/_components/ApplyFormMessage";
import { FormattedFormValidationWarning } from "src/types/applyForm/types";
import { useTranslationsMock } from "src/utils/testing/intlMocks";

import RadioWidget from "src/components/apply-form/widgets/RadioWidget";

jest.mock("next-intl", () => ({
  useTranslations: () => useTranslationsMock(),
}));

const WidgetProps = {
  id: "test",
  schema: {
    title: "Choose an option",
    enum: ["Option 1", "Option 2", "Option 3"],
  },
  value: "Option 1",
  required: true,
  options: {},
};

describe("RadioWidget", () => {
  it("renders the title and radio options", () => {
    render(<RadioWidget {...WidgetProps} />);
    expect(screen.getByText("Choose an option")).toBeInTheDocument();
    expect(screen.getByLabelText("Option 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Option 2")).toBeInTheDocument();
    expect(screen.getByLabelText("Option 3")).toBeInTheDocument();
  });

  it("sets the correct default value", () => {
    render(<RadioWidget {...WidgetProps} />);
    const defaultOption = screen.getByLabelText("Option 1");
    expect(defaultOption).toBeChecked();
  });

  it("handles value changes", () => {
    const mockOnChange = jest.fn();
    const props = {
      ...WidgetProps,
      onChange: mockOnChange,
      updateOnInput: true,
    };

    render(<RadioWidget {...props} />);
    const option2 = screen.getByLabelText("Option 2");
    fireEvent.click(option2);
    expect(mockOnChange).toHaveBeenCalledWith("Option 2");
  });

  it("renders required attribute when necessary", () => {
    render(<RadioWidget {...WidgetProps} />);
    const option1 = screen.getByLabelText("Option 1");
    expect(option1).toBeRequired();
  });

  it("disables options when disabled is true", () => {
    const props = { ...WidgetProps, disabled: true };
    render(<RadioWidget {...props} />);
    expect(screen.getByLabelText("Option 1")).toBeDisabled();
    expect(screen.getByLabelText("Option 2")).toBeDisabled();
    expect(screen.getByLabelText("Option 3")).toBeDisabled();
  });

  it.each([
    ["Option 2", "Option 2"],
    [undefined, "Option 1"],
  ])(
    "focuses the checked radio, or the first radio when none is checked, from the error summary link (value %s)",
    async (value, focused) => {
      const user = userEvent.setup();

      const warnings: FormattedFormValidationWarning[] = [
        {
          field: `$.${WidgetProps.id}`,
          message: `'${WidgetProps.id}' is a required property`,
          formatted: "Choose an option is required",
          type: "required",
          value: null,
          htmlField: WidgetProps.id,
          definition: `/properties/${WidgetProps.id}`,
        },
      ];

      render(
        <>
          <ApplyFormMessage
            error={false}
            validationWarnings={warnings}
            saved={true}
          />
          <RadioWidget {...WidgetProps} value={value} />
        </>,
      );

      const link = screen.getByRole("link", {
        name: "Choose an option is required",
      });

      await user.click(link);

      expect(screen.getByLabelText(focused)).toHaveFocus();
      // A focusable group takes focus on each label click, before the radio does.
      expect(screen.getByRole("radiogroup")).not.toHaveAttribute("tabindex");
    },
  );
});
