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

  it("is disabled and shows progress text while the retry is in flight", () => {
    mockIsPending.mockReturnValue(true);
    render(<PaginatedTableRetryButton />);

    const button = screen.getByRole("button", { name: "retrying" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-disabled", "true");
  });

  it("passes accessibility scan", async () => {
    const { container } = render(<PaginatedTableRetryButton />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
