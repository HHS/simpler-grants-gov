import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { createRef } from "react";
import { ModalRef } from "@trussworks/react-uswds";

import { DeleteFileModal } from "./DeleteFileModal";

const defaultProps = {
  deletePending: false,
  handleDeleteFile: jest.fn(),
  modalId: "delete-file-modal",
  modalRef: { current: null },
  pendingDeleteName: undefined,
};

// react-uswds 13 hides closed dialogs from assistive technology, so open the
// modal before querying its buttons by role
const openModal = (modalRef: { current: ModalRef | null }) =>
  act(() => {
    modalRef.current?.toggleModal(undefined, true);
  });

describe("DeleteFileModal", () => {
  afterEach(() => {
    jest.resetAllMocks();
  });
  it("calls handleDeleteFile when clicking the delete button", async () => {
    const handleDeleteFile = jest.fn();
    const modalRef = createRef<ModalRef>();
    render(
      <DeleteFileModal
        {...defaultProps}
        modalRef={modalRef}
        handleDeleteFile={handleDeleteFile}
      />,
    );
    openModal(modalRef);

    const deleteButton = screen.getByRole("button", { name: "deleteFileCta" });
    expect(deleteButton).toBeInTheDocument();

    await userEvent.click(deleteButton);
    expect(handleDeleteFile).toHaveBeenCalledTimes(1);
  });
  it("disables the delete button when delete is pending", () => {
    const modalRef = createRef<ModalRef>();
    render(
      <DeleteFileModal
        {...defaultProps}
        modalRef={modalRef}
        deletePending={true}
      />,
    );
    openModal(modalRef);

    const deleteButton = screen.getByRole("button", { name: "deleting" });
    expect(deleteButton).toBeDisabled();
  });
  it("displays the pendingDeleteName when provided", () => {
    render(
      <DeleteFileModal {...defaultProps} pendingDeleteName="my-file.pdf" />,
    );

    expect(screen.getByText("titleText my-file.pdf?")).toBeInTheDocument();
  });
  it("displays a generic caution title when no pendingDeleteName is provided", () => {
    render(<DeleteFileModal {...defaultProps} pendingDeleteName={undefined} />);

    expect(screen.getByText("cautionDeletingAttachment")).toBeInTheDocument();
  });
});
