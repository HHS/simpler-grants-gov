import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { axe } from "jest-axe";
import {
  APPLICATION_ACCESS_ROLE_IDS,
  MODIFY_APPLICATIONS_ROLE_ID,
  ORG_COLLABORATOR_ROLE_ID,
  SUBMIT_APPLICATIONS_ROLE_ID,
  VIEW_APPLICATIONS_ROLE_ID,
} from "src/constants/roles";

import { SaveErrorAlert, SaveErrorProvider } from "./SaveErrorAlert";
import { UpdatePermissionsForm } from "./UpdatePermissionsForm";

const GRANULAR_ROLE_IDS = [
  VIEW_APPLICATIONS_ROLE_ID,
  MODIFY_APPLICATIONS_ROLE_ID,
  SUBMIT_APPLICATIONS_ROLE_ID,
];

type ClientFetchArgs = [string, { method: string; body: string }];

const clientFetchMock = jest.fn<Promise<unknown>, ClientFetchArgs>();

jest.mock("src/hooks/useClientFetch", () => ({
  useClientFetch: () => ({
    clientFetch: clientFetchMock,
  }),
}));

const routerRefreshMock = jest.fn();
const router = { refresh: routerRefreshMock };

jest.mock("next/navigation", () => ({
  useRouter: () => router,
}));

type NavigationGuardOptions = { enabled: boolean; confirm: () => boolean };

const useNavigationGuardMock = jest.fn<void, [NavigationGuardOptions]>();

jest.mock("next-navigation-guard", () => ({
  useNavigationGuard: (options: NavigationGuardOptions) =>
    useNavigationGuardMock(options),
}));

const applications = [
  { applicationId: "app-1", applicationName: "Application Name 1" },
  { applicationId: "app-2", applicationName: "Application Name 2" },
];

const initialValues = {
  accessScope: "all" as const,
  selectedApplicationIds: [],
  isExternal: false,
};

const formIds = {
  organizationId: "org-1",
  userId: "user-1",
  baseRoleId: ORG_COLLABORATOR_ROLE_ID,
};

// The save error is shown in the page level alert, so it's rendered alongside
// the form the same way the page does.
const renderForm = (applicationsList = applications) =>
  render(
    <SaveErrorProvider>
      <SaveErrorAlert />
      <UpdatePermissionsForm
        {...formIds}
        initialValues={initialValues}
        applications={applicationsList}
      />
    </SaveErrorProvider>,
  );

const lastRequestBody = () =>
  JSON.parse(
    clientFetchMock.mock.calls[clientFetchMock.mock.calls.length - 1][1].body,
  ) as unknown;

const saveAndConfirm = async () => {
  fireEvent.click(screen.getByTestId("save-permission-updates"));
  fireEvent.click(screen.getByTestId("confirm-permission-updates"));
  await waitFor(() => expect(clientFetchMock).toHaveBeenCalled());
};

const lastGuardOptions = () =>
  useNavigationGuardMock.mock.calls[
    useNavigationGuardMock.mock.calls.length - 1
  ][0];

const lastGuardEnabled = () => lastGuardOptions().enabled;

// The modal stays in the DOM and is shown or hidden with a class
const confirmModal = () => screen.getByRole("dialog", { hidden: true });

describe("UpdatePermissionsForm", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clientFetchMock.mockResolvedValue({ data: {} });
  });

  it("renders the access options, application picker and External checkbox", () => {
    renderForm();

    expect(screen.getByLabelText(/^accessAll/)).toBeChecked();
    expect(screen.getByLabelText(/^accessSelected/)).not.toBeChecked();
    expect(screen.getByLabelText("Application Name 1")).toBeInTheDocument();
    expect(screen.getByLabelText("externalCheckbox")).not.toBeChecked();
    expect(screen.getByTestId("save-permission-updates")).toBeInTheDocument();
  });

  it("disables the application picker until access is limited", () => {
    renderForm();

    expect(screen.getByLabelText("Application Name 1")).toBeDisabled();

    fireEvent.click(screen.getByLabelText(/^accessSelected/));

    expect(screen.getByLabelText("Application Name 1")).toBeEnabled();
  });

  it("shows all applications as selected while access isn't limited", () => {
    renderForm();

    expect(screen.getByTestId("all-applications")).toHaveTextContent(
      "allApplications",
    );
  });

  it("explains when the organization has no applications", () => {
    renderForm([]);

    expect(screen.getByTestId("no-applications-started")).toHaveTextContent(
      "noApplicationsStarted",
    );
    expect(
      screen.queryByRole("checkbox", { name: /Application Name/ }),
    ).not.toBeInTheDocument();
    // the right-hand column still shows "All applications" for the default scope
    expect(screen.getByTestId("all-applications")).toHaveTextContent(
      "allApplications",
    );
  });

  it("lists the selected applications", () => {
    renderForm();

    fireEvent.click(screen.getByLabelText(/^accessSelected/));
    expect(screen.getByTestId("no-applications-selected")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Application Name 2"));

    expect(screen.getByTestId("selected-applications")).toHaveTextContent(
      "Application Name 2",
    );
    expect(screen.getByTestId("selected-applications")).not.toHaveTextContent(
      "Application Name 1",
    );

    fireEvent.click(screen.getByLabelText("Application Name 2"));

    expect(screen.getByTestId("no-applications-selected")).toBeInTheDocument();
  });

  it("loads limited access with the user's applications checked and listed", () => {
    render(
      <UpdatePermissionsForm
        {...formIds}
        initialValues={{
          accessScope: "selected",
          selectedApplicationIds: ["app-2"],
          isExternal: true,
        }}
        applications={applications}
      />,
      { wrapper: SaveErrorProvider },
    );

    expect(screen.getByLabelText(/^accessSelected/)).toBeChecked();
    expect(screen.getByLabelText("Application Name 1")).not.toBeChecked();
    expect(screen.getByLabelText("Application Name 2")).toBeChecked();
    expect(screen.getByTestId("selected-applications")).toHaveTextContent(
      "Application Name 2",
    );
    expect(screen.getByTestId("selected-applications")).not.toHaveTextContent(
      "Application Name 1",
    );
    expect(screen.getByLabelText("externalCheckbox")).toBeChecked();
  });

  it("keeps hidden application selections while access is set to all", () => {
    renderForm();

    fireEvent.click(screen.getByLabelText(/^accessSelected/));
    fireEvent.click(screen.getByLabelText("Application Name 1"));
    fireEvent.click(screen.getByLabelText(/^accessAll/));
    fireEvent.click(screen.getByLabelText(/^accessSelected/));

    expect(screen.getByLabelText("Application Name 1")).toBeChecked();
  });

  it("toggles the External checkbox", () => {
    renderForm();

    fireEvent.click(screen.getByLabelText("externalCheckbox"));

    expect(screen.getByLabelText("externalCheckbox")).toBeChecked();
  });

  it("only warns about leaving the page once something has changed", () => {
    renderForm();

    expect(lastGuardEnabled()).toBe(false);

    fireEvent.click(screen.getByLabelText("externalCheckbox"));
    expect(lastGuardEnabled()).toBe(true);
  });

  it.each([
    [
      "the External label",
      () => {
        fireEvent.click(screen.getByLabelText("externalCheckbox"));
        fireEvent.click(screen.getByLabelText("externalCheckbox"));
      },
    ],
    [
      "application access",
      () => {
        fireEvent.click(screen.getByLabelText(/^accessSelected/));
        fireEvent.click(screen.getByLabelText(/^accessAll/));
      },
    ],
    [
      "an application selection",
      () => {
        fireEvent.click(screen.getByLabelText(/^accessSelected/));
        fireEvent.click(screen.getByLabelText("Application Name 1"));
        fireEvent.click(screen.getByLabelText("Application Name 1"));
      },
    ],
  ])(
    "stays dirty when %s is changed back to its loaded value",
    (_label, changeAndRevert) => {
      renderForm();

      changeAndRevert();

      expect(lastGuardEnabled()).toBe(true);
    },
  );

  it("asks to confirm before saving", () => {
    renderForm();

    fireEvent.click(screen.getByLabelText(/^accessSelected/));
    fireEvent.click(screen.getByLabelText("Application Name 1"));
    fireEvent.click(screen.getByTestId("save-permission-updates"));

    // the confirmation modal's description, translated as its key in tests
    expect(screen.getByText("description")).toBeInTheDocument();
    expect(screen.getByTestId("confirm-permission-updates")).toHaveTextContent(
      "confirm",
    );
    // nothing is saved until the user confirms
    expect(clientFetchMock).not.toHaveBeenCalled();
    expect(lastGuardEnabled()).toBe(true);
  });

  it("sends one PUT with the granular roles organization-wide when access is set to all", async () => {
    render(
      <UpdatePermissionsForm
        {...formIds}
        initialValues={{
          accessScope: "selected",
          selectedApplicationIds: ["app-1"],
          isExternal: false,
        }}
        applications={applications}
      />,
      { wrapper: SaveErrorProvider },
    );

    fireEvent.click(screen.getByLabelText(/^accessAll/));
    await saveAndConfirm();

    expect(clientFetchMock).toHaveBeenCalledTimes(1);
    expect(clientFetchMock).toHaveBeenCalledWith(
      "/api/user/organizations/org-1/users/user-1",
      expect.objectContaining({ method: "PUT" }),
    );
    expect(lastRequestBody()).toEqual({
      role_ids: [ORG_COLLABORATOR_ROLE_ID, ...GRANULAR_ROLE_IDS],
      individual_application_roles: [],
      is_external: false,
    });
  });

  it("sends Submit organization-wide and View and Modify for each selected application when access is limited", async () => {
    renderForm();

    fireEvent.click(screen.getByLabelText(/^accessSelected/));
    fireEvent.click(screen.getByLabelText("Application Name 2"));
    fireEvent.click(screen.getByLabelText("Application Name 1"));
    fireEvent.click(screen.getByLabelText("externalCheckbox"));
    await saveAndConfirm();

    expect(lastRequestBody()).toEqual({
      role_ids: [ORG_COLLABORATOR_ROLE_ID, SUBMIT_APPLICATIONS_ROLE_ID],
      individual_application_roles: [
        { application_id: "app-2", role_ids: APPLICATION_ACCESS_ROLE_IDS },
        { application_id: "app-1", role_ids: APPLICATION_ACCESS_ROLE_IDS },
      ],
      is_external: true,
    });
  });

  it("shows success, clears the unsaved changes warning and reloads the page once the save goes through", async () => {
    renderForm();

    fireEvent.click(screen.getByLabelText("externalCheckbox"));
    await saveAndConfirm();

    expect(
      await screen.findByTestId("save-permissions-success"),
    ).toHaveTextContent("saveSuccess");
    expect(lastGuardEnabled()).toBe(false);
    expect(routerRefreshMock).toHaveBeenCalledTimes(1);
    expect(confirmModal()).toHaveClass("is-hidden");
    expect(screen.getByLabelText("externalCheckbox")).toBeChecked();
  });

  it("hides the success message once something changes again", async () => {
    renderForm();

    fireEvent.click(screen.getByLabelText("externalCheckbox"));
    await saveAndConfirm();
    await screen.findByTestId("save-permissions-success");

    fireEvent.click(screen.getByLabelText("externalCheckbox"));

    expect(
      screen.queryByTestId("save-permissions-success"),
    ).not.toBeInTheDocument();
    expect(lastGuardEnabled()).toBe(true);
  });

  it("closes the confirmation, shows the page error and keeps the edits when the save fails", async () => {
    clientFetchMock.mockRejectedValue(new Error("failed: 422"));
    const consoleErrorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    renderForm();

    fireEvent.click(screen.getByLabelText(/^accessSelected/));
    fireEvent.click(screen.getByLabelText("Application Name 1"));
    await saveAndConfirm();

    const errorAlert = await screen.findByTestId("save-permissions-error");
    expect(errorAlert).toHaveTextContent("heading");
    expect(errorAlert).toHaveTextContent("message");
    expect(
      screen.queryByTestId("save-permissions-success"),
    ).not.toBeInTheDocument();
    expect(confirmModal()).toHaveClass("is-hidden");
    expect(lastGuardEnabled()).toBe(true);
    expect(routerRefreshMock).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^accessSelected/)).toBeChecked();
    expect(screen.getByLabelText("Application Name 1")).toBeChecked();
    consoleErrorSpy.mockRestore();
  });

  it("clears the page error once a retried save goes through", async () => {
    clientFetchMock.mockRejectedValueOnce(new Error("failed: 500"));
    const consoleErrorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    renderForm();

    fireEvent.click(screen.getByLabelText("externalCheckbox"));
    await saveAndConfirm();
    await screen.findByTestId("save-permissions-error");

    fireEvent.click(screen.getByTestId("save-permission-updates"));
    fireEvent.click(screen.getByTestId("confirm-permission-updates"));

    expect(
      await screen.findByTestId("save-permissions-success"),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("save-permissions-error"),
    ).not.toBeInTheDocument();
    expect(clientFetchMock).toHaveBeenCalledTimes(2);
    consoleErrorSpy.mockRestore();
  });

  it("keeps the changes unsaved when the save is cancelled", () => {
    renderForm();

    fireEvent.click(screen.getByLabelText(/^accessSelected/));
    fireEvent.click(screen.getByLabelText("Application Name 1"));
    fireEvent.click(screen.getByTestId("save-permission-updates"));
    fireEvent.click(screen.getByRole("button", { name: "cancel" }));

    expect(lastGuardEnabled()).toBe(true);
  });

  it("clears hidden application selections on save", async () => {
    renderForm();

    fireEvent.click(screen.getByLabelText(/^accessSelected/));
    fireEvent.click(screen.getByLabelText("Application Name 1"));
    fireEvent.click(screen.getByLabelText(/^accessAll/));
    await saveAndConfirm();

    await waitFor(() =>
      expect(screen.getByLabelText("Application Name 1")).not.toBeChecked(),
    );
  });

  describe("application selection error", () => {
    const limitAccessAndSave = () => {
      fireEvent.click(screen.getByLabelText(/^accessSelected/));
      fireEvent.click(screen.getByTestId("save-permission-updates"));
    };

    it("shows an error instead of the confirmation when no application is selected", () => {
      renderForm();

      limitAccessAndSave();

      expect(
        screen.getByText("applicationSelectionRequired"),
      ).toBeInTheDocument();
      expect(confirmModal()).toHaveClass("is-hidden");
      expect(screen.getByLabelText("Application Name 1")).toHaveFocus();
    });

    it("doesn't show the error before saving", () => {
      renderForm();

      fireEvent.click(screen.getByLabelText(/^accessSelected/));

      expect(
        screen.queryByText("applicationSelectionRequired"),
      ).not.toBeInTheDocument();
    });

    it("hides the error once an application is selected", () => {
      renderForm();

      limitAccessAndSave();
      fireEvent.click(screen.getByLabelText("Application Name 2"));

      expect(
        screen.queryByText("applicationSelectionRequired"),
      ).not.toBeInTheDocument();
    });

    it("hides the error when access is set back to all", () => {
      renderForm();

      limitAccessAndSave();
      fireEvent.click(screen.getByLabelText(/^accessAll/));

      expect(
        screen.queryByText("applicationSelectionRequired"),
      ).not.toBeInTheDocument();
    });

    it("lets the user save a limited access with no selection when the organization has no applications", () => {
      renderForm([]);

      limitAccessAndSave();

      expect(
        screen.queryByText("applicationSelectionRequired"),
      ).not.toBeInTheDocument();
      expect(
        screen.getByTestId("confirm-permission-updates"),
      ).toBeInTheDocument();
    });

    it("ignores selected IDs that aren't in the organization's applications", () => {
      render(
        <UpdatePermissionsForm
          {...formIds}
          initialValues={{
            ...initialValues,
            accessScope: "selected",
            selectedApplicationIds: ["removed-app"],
          }}
          applications={applications}
        />,
        { wrapper: SaveErrorProvider },
      );

      fireEvent.click(screen.getByTestId("save-permission-updates"));

      expect(
        screen.getByText("applicationSelectionRequired"),
      ).toBeInTheDocument();
    });

    it("has no accessibility violations with the error showing", async () => {
      const { container } = renderForm();

      limitAccessAndSave();

      expect(await axe(container)).toHaveNoViolations();
    });
  });

  it("asks the browser to confirm before leaving with unsaved changes", () => {
    const confirmSpy = jest.spyOn(window, "confirm").mockReturnValue(false);
    renderForm();

    expect(lastGuardOptions().confirm()).toBe(false);
    expect(confirmSpy).toHaveBeenCalledWith("unsavedChangesWarning");
    confirmSpy.mockRestore();
  });

  it("has no accessibility violations", async () => {
    const { container } = renderForm();

    expect(await axe(container)).toHaveNoViolations();
  });
});
