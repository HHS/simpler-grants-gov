import { act, fireEvent, render, screen } from "@testing-library/react";
import { expectDialogClosed } from "src/utils/testing/modalTestUtils";

import { DeleteSavedSearchModal } from "./DeleteSavedSearchModal";

const mockUseUser = jest.fn(() => ({
  user: {
    isLoggedIn: true,
  },
}));

const routerPush = jest.fn(() => Promise.resolve(true));
const clientFetchMock = jest.fn();

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(() => "/test") as jest.Mock<string>,
  useRouter: () => ({
    push: routerPush,
  }),
}));

jest.mock("src/services/auth/useUser", () => ({
  useUser: () => mockUseUser(),
}));

jest.mock("src/hooks/useClientFetch", () => ({
  useClientFetch: () => ({
    clientFetch: (...args: unknown[]) => clientFetchMock(...args) as unknown,
  }),
}));

jest.useFakeTimers();

describe("DeleteSavedSearchModal", () => {
  afterEach(() => {
    clientFetchMock.mockReset();
    mockUseUser.mockReturnValue({ user: { isLoggedIn: true } });
    jest.clearAllTimers();
  });

  // One of these renders per saved search row. The modal id used to be the
  // literal "save-search", so every row shared an id and each row's opener
  // pointed aria-controls at the first row's dialog.
  // https://github.com/HHS/simpler-grants-gov/issues/11493
  it("gives each row's dialog an id scoped to its saved search", () => {
    render(
      <>
        <DeleteSavedSearchModal
          queryName="first query"
          savedSearchId="1"
          deleteText="delete"
        />
        <DeleteSavedSearchModal
          queryName="second query"
          savedSearchId="2"
          deleteText="delete"
        />
      </>,
    );

    const ids = screen
      .getAllByRole("dialog", { hidden: true })
      .map((d) => d.id);
    expect(ids).toEqual(["delete-save-search-1", "delete-save-search-2"]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("displays a working modal toggle button", async () => {
    const { rerender } = render(
      <DeleteSavedSearchModal
        queryName="excellent query"
        savedSearchId="1"
        deleteText="delete"
      />,
    );

    expectDialogClosed();

    const toggle = await screen.findByTestId(
      "open-delete-saved-search-modal-button-1",
    );
    act(() => toggle.click());

    rerender(
      <DeleteSavedSearchModal
        queryName="excellent query"
        savedSearchId="1"
        deleteText="delete"
      />,
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
  it("modal can be closed as expected", async () => {
    const { rerender } = render(
      <DeleteSavedSearchModal
        queryName="excellent query"
        savedSearchId="1"
        deleteText="delete"
      />,
    );

    const toggle = await screen.findByTestId(
      "open-delete-saved-search-modal-button-1",
    );
    act(() => toggle.click());

    rerender(
      <DeleteSavedSearchModal
        queryName="excellent query"
        savedSearchId="1"
        deleteText="delete"
      />,
    );

    const closeButton = await screen.findByText("cancelText");
    act(() => closeButton.click());

    rerender(
      <DeleteSavedSearchModal
        queryName="excellent query"
        savedSearchId="1"
        deleteText="delete"
      />,
    );

    expectDialogClosed();
  });

  // Cancel takes initial focus, so Enter on it must only cancel. The modal used
  // to delete on any Enter key press inside the dialog.
  it("does not delete when Enter is pressed on Cancel", async () => {
    render(
      <DeleteSavedSearchModal
        savedSearchId="1"
        deleteText="delete"
        queryName="excellent query"
      />,
    );
    const toggle = await screen.findByTestId(
      "open-delete-saved-search-modal-button-1",
    );
    act(() => toggle.click());

    fireEvent.keyDown(screen.getByRole("button", { name: "cancelText" }), {
      key: "Enter",
    });

    expect(clientFetchMock).not.toHaveBeenCalled();
  });

  it("deletes once, without a close path or a second request, while the delete is pending", async () => {
    clientFetchMock.mockReturnValue(new Promise(() => undefined));
    render(
      <DeleteSavedSearchModal
        savedSearchId="1"
        deleteText="delete"
        queryName="excellent query"
      />,
    );
    const toggle = await screen.findByTestId(
      "open-delete-saved-search-modal-button-1",
    );
    act(() => toggle.click());

    const deleteButton = screen.getByTestId("delete-saved-search-button-1");
    act(() => deleteButton.click());
    act(() => deleteButton.click());

    expect(clientFetchMock).toHaveBeenCalledTimes(1);
    expect(deleteButton).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("status")).toHaveTextContent("loading");
    expect(screen.getByRole("button", { name: "cancelText" })).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Close this window" }),
    ).not.toBeInTheDocument();
  });

  // e.g. signed out in another tab: no request is sent, so the dialog must not
  // get stuck in a pending state that cannot be dismissed
  it("stays dismissible when delete is pressed while signed out", async () => {
    mockUseUser.mockReturnValue({ user: { isLoggedIn: false } });
    render(
      <DeleteSavedSearchModal
        savedSearchId="1"
        deleteText="delete"
        queryName="excellent query"
      />,
    );
    const toggle = await screen.findByTestId(
      "open-delete-saved-search-modal-button-1",
    );
    act(() => toggle.click());

    const deleteButton = screen.getByTestId("delete-saved-search-button-1");
    act(() => deleteButton.click());

    expect(clientFetchMock).not.toHaveBeenCalled();
    expect(deleteButton).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("button", { name: "cancelText" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Close this window" }),
    ).toBeInTheDocument();
  });

  it("displays an API error if API returns an error", async () => {
    clientFetchMock.mockRejectedValue(new Error());
    const { rerender } = render(
      <DeleteSavedSearchModal
        queryName="excellent query"
        savedSearchId="1"
        deleteText="delete"
      />,
    );

    const toggle = await screen.findByTestId(
      "open-delete-saved-search-modal-button-1",
    );
    act(() => toggle.click());

    rerender(
      <DeleteSavedSearchModal
        queryName="excellent query"
        savedSearchId="1"
        deleteText="delete"
      />,
    );

    const saveButton = await screen.findByTestId(
      "delete-saved-search-button-1",
    );
    act(() => saveButton.click());

    rerender(
      <DeleteSavedSearchModal
        queryName="excellent query"
        savedSearchId="1"
        deleteText="delete"
      />,
    );

    const error = await screen.findByText("apiError");

    expect(error).toBeInTheDocument();
  });

  it("displays a success message on successful save", async () => {
    clientFetchMock.mockResolvedValue({ id: "123" });
    const { rerender } = render(
      <DeleteSavedSearchModal
        queryName="excellent query"
        savedSearchId="1"
        deleteText="delete"
      />,
    );

    const toggle = await screen.findByTestId(
      "open-delete-saved-search-modal-button-1",
    );
    act(() => toggle.click());

    rerender(
      <DeleteSavedSearchModal
        queryName="excellent query"
        savedSearchId="1"
        deleteText="delete"
      />,
    );

    const saveButton = await screen.findByTestId(
      "delete-saved-search-button-1",
    );
    act(() => saveButton.click());

    rerender(
      <DeleteSavedSearchModal
        queryName="excellent query"
        savedSearchId="1"
        deleteText="delete"
      />,
    );

    const success = await screen.findByText("successTitle");

    expect(success).toBeInTheDocument();
  });
});
