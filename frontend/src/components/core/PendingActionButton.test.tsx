import { fireEvent, render, screen } from "@testing-library/react";

import { PendingActionButton } from "src/components/core/PendingActionButton";

describe("PendingActionButton", () => {
  it("runs its action when not pending", () => {
    const actionHandler = jest.fn<void, []>();
    render(
      <PendingActionButton
        isPending={false}
        pendingText="Removing"
        onClick={actionHandler}
      >
        Remove user
      </PendingActionButton>,
    );

    const button = screen.getByRole("button", { name: "Remove user" });
    expect(button).not.toHaveAttribute("aria-disabled");
    fireEvent.click(button);

    expect(actionHandler).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("stays focusable but ignores activation while pending, and announces the pending state", () => {
    const actionHandler = jest.fn<void, []>();
    render(
      <PendingActionButton
        isPending
        pendingText="Removing"
        onClick={actionHandler}
      >
        Remove user
      </PendingActionButton>,
    );

    const button = screen.getByRole("button", { name: "Removing" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toBeEnabled();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    button.focus();
    expect(button).toHaveFocus();

    fireEvent.click(button);
    expect(actionHandler).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Removing");
  });

  it("keeps the same button element when the action starts, so focus is not lost", () => {
    const { rerender } = render(
      <PendingActionButton
        isPending={false}
        pendingText="Removing"
        onClick={jest.fn()}
      >
        Remove user
      </PendingActionButton>,
    );
    const button = screen.getByRole("button", { name: "Remove user" });
    button.focus();

    rerender(
      <PendingActionButton isPending pendingText="Removing" onClick={jest.fn()}>
        Remove user
      </PendingActionButton>,
    );

    expect(screen.getByRole("button", { name: "Removing" })).toBe(button);
    expect(button).toHaveFocus();
  });
});
