import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import { PaginatedTableRetryButton } from "src/components/core/paginatedTable/PaginatedTableRetryButton";

const mockRefresh = jest.fn();
const mockIsPending = jest.fn();
const mockStartTransition = jest.fn((callback: () => void) => callback());

jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

jest.mock("react", () => ({
  ...jest.requireActual<typeof import("react")>("react"),
  useTransition: (): [boolean, typeof mockStartTransition] => [
    mockIsPending() as boolean,
    mockStartTransition,
  ],
}));

describe("PaginatedTableRetryButton", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsPending.mockReturnValue(false);
  });

  it("renders a translated try again button", () => {
    render(<PaginatedTableRetryButton />);
    expect(screen.getByRole("button", { name: "retry" })).toBeEnabled();
  });

  it("re-renders the current route in a transition when clicked", async () => {
    render(<PaginatedTableRetryButton />);
    await userEvent.click(screen.getByRole("button", { name: "retry" }));

    expect(mockStartTransition).toHaveBeenCalledTimes(1);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it("is aria-disabled (not disabled, so it keeps focus) and shows progress text while the retry is in flight", () => {
    mockIsPending.mockReturnValue(true);
    render(<PaginatedTableRetryButton />);

    const button = screen.getByRole("button", { name: "retrying" });
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute("aria-disabled", "true");
  });

  it("ignores presses while the retry is in flight", async () => {
    mockIsPending.mockReturnValue(true);
    render(<PaginatedTableRetryButton />);
    await userEvent.click(screen.getByRole("button", { name: "retrying" }));

    expect(mockStartTransition).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("keeps focus on the button when it is pressed with the keyboard", async () => {
    const { rerender } = render(<PaginatedTableRetryButton />);
    const button = screen.getByRole("button", { name: "retry" });
    button.focus();
    await userEvent.keyboard("{Enter}");
    mockIsPending.mockReturnValue(true);
    rerender(<PaginatedTableRetryButton />);

    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "retrying" })).toHaveFocus();
  });

  it("announces the retry and, if the error is shown again, the failure", async () => {
    const { rerender } = render(
      <PaginatedTableRetryButton failureMessage="could not load" />,
    );
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();

    await userEvent.click(screen.getByRole("button", { name: "retry" }));
    mockIsPending.mockReturnValue(true);
    rerender(<PaginatedTableRetryButton failureMessage="could not load" />);
    expect(status).toHaveTextContent("retrying");

    // the refresh finished and this button is still on screen: the retry failed
    mockIsPending.mockReturnValue(false);
    rerender(<PaginatedTableRetryButton failureMessage="could not load" />);
    expect(status).toHaveTextContent("could not load");
  });

  it("moves focus to the table when a successful retry replaces the error", async () => {
    // stands in for the table that the refreshed server render puts in place of the error
    const table = document.createElement("div");
    table.className = "paginated-table";
    table.tabIndex = -1;
    document.body.appendChild(table);

    const { unmount } = render(<PaginatedTableRetryButton />);
    const button = screen.getByRole("button", { name: "retry" });
    await userEvent.click(button);
    // removing the focused button leaves focus on <body>
    button.blur();
    unmount();

    expect(table).toHaveFocus();
    table.remove();
  });

  it("does not move focus when it is removed without having been pressed", () => {
    const table = document.createElement("div");
    table.className = "paginated-table";
    table.tabIndex = -1;
    document.body.appendChild(table);
    const { unmount } = render(<PaginatedTableRetryButton />);
    unmount();
    expect(table).not.toHaveFocus();
    table.remove();
  });

  it("passes accessibility scan", async () => {
    const { container } = render(<PaginatedTableRetryButton />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
