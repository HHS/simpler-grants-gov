import { screen } from "@testing-library/react";

/**
 * Asserts that a modal dialog is closed: still rendered, but hidden from
 * assistive technology.
 *
 * react-uswds marks a closed dialog `aria-hidden`, which removes it from role
 * queries. Checking only that `queryByRole("dialog")` finds nothing would also
 * pass if the dialog had stopped rendering entirely, so this checks both.
 *
 * Pass the dialog's id when more than one dialog is rendered.
 */
export const expectDialogClosed = (dialogId?: string) => {
  if (dialogId) {
    const dialog = screen
      .getAllByRole("dialog", { hidden: true })
      .find((element) => element.id === dialogId);
    expect(dialog).toHaveAttribute("aria-hidden", "true");
    return;
  }
  expect(screen.getByRole("dialog", { hidden: true })).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
};
