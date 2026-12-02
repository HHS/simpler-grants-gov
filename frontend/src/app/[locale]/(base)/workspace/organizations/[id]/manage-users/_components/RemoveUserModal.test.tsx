import { act, fireEvent, render, screen } from "@testing-library/react";

import { type RefObject } from "react";

import "@testing-library/jest-dom";

import { RemoveUserModal } from "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/_components/RemoveUserModal";

import type { ModalRef } from "@trussworks/react-uswds";

type TranslationFunction = (key: string, values?: { name?: string }) => string;

const useTranslationsMock = jest.fn<TranslationFunction, [string]>(
  (_namespace: string) => (key: string, values?: { name?: string }) => {
    if (key === "description") {
      return `description for ${values?.name ?? ""}`;
    }
    return key;
  },
);

jest.mock("next-intl", () => ({
  useTranslations: (namespace: string) => useTranslationsMock(namespace),
}));

describe("RemoveUserModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders header, interpolated description, and buttons", () => {
    const modalReference: RefObject<ModalRef | null> = { current: null };
    const confirmHandler = jest.fn<void, []>();
    const cancelHandler = jest.fn<void, []>();

    render(
      <RemoveUserModal
        isSubmitting={false}
        modalRef={modalReference}
        userName="Ada Lovelace"
        onConfirm={confirmHandler}
        onCancel={cancelHandler}
      />,
    );
    // react-uswds 13 hides closed dialogs from assistive technology
    act(() => {
      modalReference.current?.toggleModal(undefined, true);
    });

    expect(screen.getByText("header")).toBeVisible();
    expect(screen.getByText("description for Ada Lovelace")).toBeVisible();

    const confirmButton = screen.getByRole("button", {
      name: "removeUser",
    });
    const cancelButton = screen.getByRole("button", {
      name: "cancel",
    });

    expect(confirmButton).toBeEnabled();
    expect(cancelButton).toBeEnabled();

    fireEvent.click(confirmButton);
    expect(confirmHandler).toHaveBeenCalledTimes(1);
  });

  it("keeps the confirm button mounted while submitting, without allowing a second submission or dismissal", () => {
    const modalReference: RefObject<ModalRef | null> = { current: null };
    const confirmHandler = jest.fn<void, []>();

    const { rerender } = render(
      <RemoveUserModal
        isSubmitting={false}
        modalRef={modalReference}
        userName="Ada Lovelace"
        onConfirm={confirmHandler}
        onCancel={jest.fn()}
      />,
    );
    // react-uswds 13 hides closed dialogs from assistive technology
    act(() => {
      modalReference.current?.toggleModal(undefined, true);
    });

    expect(screen.getByRole("button", { name: "removeUser" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "cancel" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Close this window" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    rerender(
      <RemoveUserModal
        isSubmitting
        modalRef={modalReference}
        userName="Ada Lovelace"
        onConfirm={confirmHandler}
        onCancel={jest.fn()}
      />,
    );

    // the same button stays mounted (so it keeps focus), marked busy rather than
    // disabled, and ignores further activation
    const submittingButton = screen.getByRole("button", { name: "removing" });
    expect(submittingButton).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(submittingButton);
    expect(confirmHandler).not.toHaveBeenCalled();

    // the request cannot be cancelled, so no close path is offered while pending
    expect(screen.getByRole("button", { name: "cancel" })).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Close this window" }),
    ).not.toBeInTheDocument();

    // the pending state is announced
    expect(screen.getByRole("status")).toHaveTextContent("removing");
  });
});
