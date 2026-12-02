import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { noop } from "lodash";
import { LoginModalProvider } from "src/services/auth/LoginModalProvider";
import { expectDialogClosed } from "src/utils/testing/modalTestUtils";

import { createRef, RefObject } from "react";
import { ModalRef } from "@trussworks/react-uswds";

import { PivRequiredModal } from "src/components/core/loginModal/PivRequiredModal";
import { SimplerModal } from "src/components/core/SimplerModal";

const mockUseIsSSR = jest.fn();
const createPortalSpy = jest.fn();

jest.mock("src/hooks/useIsSSR", () => ({
  useIsSSR: () => mockUseIsSSR() as unknown,
}));

// record portal calls, but still portal to document.body as the app does: an
// open modal hides every other child of body from assistive technology
jest.mock("react-dom", () => {
  const actual = jest.requireActual<typeof import("react-dom")>("react-dom");
  return {
    ...actual,
    createPortal: (...args: Parameters<typeof actual.createPortal>) => {
      createPortalSpy(...args);
      return actual.createPortal(...args);
    },
  };
});

// react-uswds 13 sets aria-hidden on closed dialogs, so a closed dialog has no
// accessible name or role. Open it before asserting what a user meets.
const openModal = (modalRef: RefObject<ModalRef | null>) =>
  act(() => {
    modalRef.current?.toggleModal(undefined, true);
  });

describe("SimplerModal", () => {
  beforeEach(() => {
    mockUseIsSSR.mockReturnValue(false);
  });
  afterEach(() => {
    jest.resetAllMocks();
  });
  it("displays header", () => {
    render(
      <SimplerModal
        modalRef={createRef()}
        titleText="title text"
        modalId="modal-id"
        className="modal-class"
        onKeyDown={noop}
        onClose={noop}
      >
        <div id="modal-id-description">content</div>
      </SimplerModal>,
    );

    expect(screen.getByText("title text")).toBeInTheDocument();
  });
  it("displays children", () => {
    render(
      <SimplerModal
        modalRef={createRef()}
        titleText="title text"
        modalId="modal-id"
        className="modal-class"
        onKeyDown={noop}
        onClose={noop}
      >
        <div id="modal-id-description">content</div>
      </SimplerModal>,
    );

    expect(screen.getByText("content")).toBeInTheDocument();
    expect(screen.getByText("content")).toBeVisible();
    expect(createPortalSpy).toHaveBeenCalled();
  });
  it("does not render to portal if ssr", () => {
    mockUseIsSSR.mockReturnValue(true);
    render(
      <SimplerModal
        modalRef={createRef()}
        titleText="title text"
        modalId="modal-id"
        className="modal-class"
        onKeyDown={noop}
        onClose={noop}
      >
        <div id="modal-id-description">content</div>
      </SimplerModal>,
    );

    expect(createPortalSpy).not.toHaveBeenCalled();
  });
  it("runs onClose handler on escape key", async () => {
    const onCloseMock = jest.fn();
    const modalRef = createRef<ModalRef>();
    render(
      <SimplerModal
        modalRef={modalRef}
        titleText="title text"
        modalId="modal-id"
        className="modal-class"
        onKeyDown={noop}
        onClose={onCloseMock}
      >
        <div id="modal-id-description">content</div>
      </SimplerModal>,
    );
    openModal(modalRef);
    screen.getByRole("button", { name: "Close this window" }).focus();
    await userEvent.keyboard("{Escape}");

    expect(onCloseMock).toHaveBeenCalled();
  });
  it("runs onClose handler on 'x' button click", async () => {
    const onCloseMock = jest.fn();
    render(
      <SimplerModal
        modalRef={createRef()}
        titleText="title text"
        modalId="modal-id"
        className="modal-class"
        onKeyDown={noop}
        onClose={onCloseMock}
      >
        <div id="modal-id-description">content</div>
      </SimplerModal>,
    );
    const xButton = screen.getByLabelText("Close this window");
    await userEvent.click(xButton);

    expect(onCloseMock).toHaveBeenCalled();
  });
  it("calls onOpen once when the modal becomes visible", async () => {
    const onOpenMock = jest.fn();
    const modalRef = createRef<ModalRef>();
    render(
      <SimplerModal
        modalRef={modalRef}
        titleText="title text"
        modalId="modal-id"
        onOpen={onOpenMock}
      >
        <div id="modal-id-description">content</div>
      </SimplerModal>,
    );

    expect(onOpenMock).not.toHaveBeenCalled();

    act(() => {
      modalRef.current?.toggleModal(undefined, true);
    });

    await waitFor(() => {
      expect(onOpenMock).toHaveBeenCalledTimes(1);
    });

    act(() => {
      modalRef.current?.toggleModal(undefined, false);
    });

    // Wait for the close to be observed before reopening, so the two
    // transitions land as separate mutation records rather than
    // coalescing into a single "still visible" observation.
    await waitFor(() => {
      expectDialogClosed();
    });

    act(() => {
      modalRef.current?.toggleModal(undefined, true);
    });

    await waitFor(() => {
      expect(onOpenMock).toHaveBeenCalledTimes(2);
    });
  });

  it("does not call onOpen when the modal is not given one", () => {
    const modalRef = createRef<ModalRef>();
    render(
      <SimplerModal
        modalRef={modalRef}
        titleText="title text"
        modalId="modal-id"
      >
        <div id="modal-id-description">content</div>
      </SimplerModal>,
    );

    expect(() => {
      act(() => {
        modalRef.current?.toggleModal(undefined, true);
      });
    }).not.toThrow();
  });

  it("runs onKeydown function on key down", async () => {
    const user = userEvent.setup();
    const keyHandlerMock = jest.fn();
    const modalRef = createRef<ModalRef>();
    render(
      <SimplerModal
        modalRef={modalRef}
        titleText="title text"
        modalId="modal-id"
        className="modal-class"
        onKeyDown={keyHandlerMock}
        onClose={noop}
      >
        <div id="modal-id-description">content</div>
      </SimplerModal>,
    );
    openModal(modalRef);
    screen.getByRole("button", { name: "Close this window" }).focus();
    await user.keyboard("!");
    expect(keyHandlerMock).toHaveBeenCalled();
  });

  describe("dismissible", () => {
    const openModalWithCloseHandler = (dismissible?: boolean) => {
      const onCloseMock = jest.fn();
      const modalRef = createRef<ModalRef>();
      render(
        <SimplerModal
          modalRef={modalRef}
          titleText="title text"
          modalId="modal-id"
          onClose={onCloseMock}
          dismissible={dismissible}
        >
          <button type="button">Remove</button>
        </SimplerModal>,
      );
      openModal(modalRef);
      return onCloseMock;
    };

    it("can be closed by clicking the overlay by default", async () => {
      const onCloseMock = openModalWithCloseHandler();

      expect(
        screen.getByRole("button", { name: "Close this window" }),
      ).toBeInTheDocument();
      await userEvent.click(screen.getByTestId("modalOverlay"));

      expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it("can be closed by Escape by default", async () => {
      const onCloseMock = openModalWithCloseHandler();

      screen.getByRole("button", { name: "Remove" }).focus();
      await userEvent.keyboard("{Escape}");

      expect(onCloseMock).toHaveBeenCalledTimes(1);
    });

    it("offers no way to close while not dismissible", async () => {
      const onCloseMock = openModalWithCloseHandler(false);

      expect(
        screen.queryByRole("button", { name: "Close this window" }),
      ).not.toBeInTheDocument();

      await userEvent.click(screen.getByTestId("modalOverlay"));
      screen.getByRole("button", { name: "Remove" }).focus();
      await userEvent.keyboard("{Escape}");

      expect(onCloseMock).not.toHaveBeenCalled();
      expect(screen.getByRole("dialog", { name: "title text" })).toHaveClass(
        "is-visible",
      );
    });

    // The realistic sequence: the modal opens dismissible, an action starts
    // while it is open, then the action finishes. react-uswds only applies
    // `forceAction` to Escape from its first render, so this is the case the
    // Escape blocking in SimplerModal exists for.
    it("blocks Escape only while an action that starts after opening is pending", async () => {
      const onCloseMock = jest.fn();
      const modalRef = createRef<ModalRef>();
      const renderModal = (dismissible: boolean) => (
        <SimplerModal
          modalRef={modalRef}
          titleText="title text"
          modalId="modal-id"
          onClose={onCloseMock}
          dismissible={dismissible}
        >
          <button type="button">Remove</button>
        </SimplerModal>
      );
      const { rerender } = render(renderModal(true));
      openModal(modalRef);
      screen.getByRole("button", { name: "Remove" }).focus();

      rerender(renderModal(false));
      await userEvent.keyboard("{Escape}");

      expect(onCloseMock).not.toHaveBeenCalled();
      expect(screen.getByRole("dialog", { name: "title text" })).toHaveClass(
        "is-visible",
      );

      rerender(renderModal(true));
      await userEvent.keyboard("{Escape}");

      expect(onCloseMock).toHaveBeenCalledTimes(1);
      expectDialogClosed();
    });
  });

  // The accessible name and description are computed from aria-labelledby and
  // aria-describedby, so they come back empty when those attributes reference an
  // id that nothing renders - which is what WAVE reports as a broken ARIA
  // reference. https://github.com/HHS/simpler-grants-gov/issues/11493
  describe("ARIA references", () => {
    it("names the dialog with the heading it renders from titleText", () => {
      const modalRef = createRef<ModalRef>();
      render(
        <SimplerModal
          modalRef={modalRef}
          titleText="title text"
          modalId="modal-id"
        >
          <p>content</p>
        </SimplerModal>,
      );
      openModal(modalRef);

      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveAttribute("aria-labelledby", "modal-id-heading");
      expect(dialog).toHaveAccessibleName("title text");
    });

    it("names the dialog with a heading supplied by children", () => {
      // Consumers such as SaveSearchModal render their own heading instead of
      // passing titleText, so the reference has to stay put in that case too.
      const modalRef = createRef<ModalRef>();
      render(
        <SimplerModal modalRef={modalRef} modalId="modal-id">
          <h2 id="modal-id-heading">title text</h2>
          <p>content</p>
        </SimplerModal>,
      );
      openModal(modalRef);

      expect(screen.getByRole("dialog")).toHaveAccessibleName("title text");
    });

    it("omits aria-describedby when no descriptionId is given", () => {
      // Defaulting this to a generated wrapper around `children` would make the
      // modal's whole body its accessible description, which screen readers read
      // out in full on open. Truss logs a console error for the missing
      // attribute; that noise beats a paragraphs-long announcement.
      const modalRef = createRef<ModalRef>();
      render(
        <SimplerModal
          modalRef={modalRef}
          titleText="title text"
          modalId="modal-id"
        >
          <p>content</p>
        </SimplerModal>,
      );
      openModal(modalRef);

      const dialog = screen.getByRole("dialog");
      expect(dialog).not.toHaveAttribute("aria-describedby");
      expect(dialog).toHaveAccessibleDescription("");
    });

    it("does not wrap children, so a consumer's own -description id stays unique", () => {
      // ShareOpportunityToOrganizationsModal renders its own sr-only description
      // element; a generated wrapper using the same id would duplicate it.
      render(
        <SimplerModal
          modalRef={createRef()}
          titleText="title text"
          modalId="modal-id"
          descriptionId="modal-id-description"
        >
          <p id="modal-id-description">the description</p>
        </SimplerModal>,
      );

      // Testing Library has no query for "how many elements carry this id",
      // which is exactly what this guards against.
      // eslint-disable-next-line testing-library/no-node-access
      const withId = document.querySelectorAll('[id="modal-id-description"]');
      expect(withId).toHaveLength(1);
    });

    // Layout renders the login modal and the PIV modal on every page, so the
    // realistic failure is two modals colliding rather than one misbehaving.
    it("keeps ids unique and references paired when modals render together", () => {
      render(
        <>
          <LoginModalProvider />
          <PivRequiredModal />
        </>,
      );

      // eslint-disable-next-line testing-library/no-node-access
      const ids = Array.from(document.querySelectorAll("[id]")).map(
        (element) => element.id,
      );
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);

      // Each dialog must resolve to its own copy, not the other modal's. Both
      // dialogs are closed (aria-hidden), so check the references directly rather
      // than computing accessible names, which hidden elements do not have.
      // Sorted by id: "piv-required-modal" then "simpler-login-modal".
      const [pivDialog, loginDialog] = screen
        .getAllByRole("dialog", { hidden: true })
        .sort((a, b) => a.id.localeCompare(b.id));
      expect(pivDialog.id).toBe("piv-required-modal");
      expect(loginDialog.id).toBe("simpler-login-modal");
      for (const dialog of [loginDialog, pivDialog]) {
        // Testing Library has no query for "the element an ARIA attribute
        // references", which is exactly what this guards against.
        // eslint-disable-next-line testing-library/no-node-access
        const label = document.getElementById(
          dialog.getAttribute("aria-labelledby") ?? "",
        );
        // eslint-disable-next-line testing-library/no-node-access
        const description = document.getElementById(
          dialog.getAttribute("aria-describedby") ?? "",
        );
        expect(dialog).toContainElement(label);
        expect(dialog).toContainElement(description);
        expect(label).toHaveTextContent(/^title$/);
        expect(description).toHaveTextContent(/^description$/);
      }
    });

    it("describes the dialog with only the element named by descriptionId", () => {
      const modalRef = createRef<ModalRef>();
      render(
        <SimplerModal
          modalRef={modalRef}
          titleText="title text"
          modalId="modal-id"
          descriptionId="modal-id-description"
        >
          <p id="modal-id-description">the description</p>
          <p>other content</p>
        </SimplerModal>,
      );
      openModal(modalRef);

      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveAttribute(
        "aria-describedby",
        "modal-id-description",
      );
      expect(dialog).toHaveAccessibleDescription("the description");
    });

    it("passes accessibility scan", async () => {
      render(
        <SimplerModal
          modalRef={createRef()}
          titleText="title text"
          modalId="modal-id"
          descriptionId="modal-id-description"
        >
          <p id="modal-id-description">content</p>
        </SimplerModal>,
      );

      // This file's createPortal spy portals the dialog to document.body, as the
      // app does, so the render container is empty - scan document.body instead.
      const results = await waitFor(() => axe(document.body));
      expect(results).toHaveNoViolations();
    });
  });
});
