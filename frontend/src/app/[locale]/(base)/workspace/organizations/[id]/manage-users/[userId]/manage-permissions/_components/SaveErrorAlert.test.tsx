import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";

import {
  SaveErrorAlert,
  SaveErrorProvider,
  useSaveError,
} from "./SaveErrorAlert";

const ShowErrorButton = () => {
  const { setShowSaveError } = useSaveError();
  return (
    <button type="button" onClick={() => setShowSaveError(true)}>
      show error
    </button>
  );
};

const renderAlert = () =>
  render(
    <SaveErrorProvider>
      <SaveErrorAlert />
      <ShowErrorButton />
    </SaveErrorProvider>,
  );

describe("SaveErrorAlert", () => {
  it("renders nothing until a save fails", () => {
    renderAlert();

    expect(
      screen.queryByTestId("save-permissions-error"),
    ).not.toBeInTheDocument();
  });

  it("shows the page error and moves focus to it", () => {
    renderAlert();

    fireEvent.click(screen.getByRole("button", { name: "show error" }));

    const errorAlert = screen.getByTestId("save-permissions-error");
    expect(errorAlert).toHaveTextContent("heading");
    expect(errorAlert).toHaveTextContent("message");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "heading",
    );
    // eslint-disable-next-line testing-library/no-node-access
    expect(document.activeElement).toContainElement(errorAlert);
  });

  it("throws if it isn't wrapped in SaveErrorProvider", () => {
    const consoleErrorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    expect(() => render(<SaveErrorAlert />)).toThrow(
      "useSaveError must be used within SaveErrorProvider",
    );
    consoleErrorSpy.mockRestore();
  });

  it("has no accessibility violations with the error showing", async () => {
    const { container } = renderAlert();

    fireEvent.click(screen.getByRole("button", { name: "show error" }));

    expect(await axe(container)).toHaveNoViolations();
  });
});
