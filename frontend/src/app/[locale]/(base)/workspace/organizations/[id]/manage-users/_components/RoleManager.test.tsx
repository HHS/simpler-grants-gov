import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import "@testing-library/jest-dom";

import type { RoleChangeModalProps } from "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/_components/RoleChangeModal";
import { RoleManager } from "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/_components/RoleManager";
import {
  MODIFY_APPLICATIONS_ROLE_ID,
  ORG_ADMIN_ROLE_ID,
  ORG_COLLABORATOR_ROLE_ID,
  SUBMIT_APPLICATIONS_ROLE_ID,
  VIEW_APPLICATIONS_ROLE_ID,
} from "src/constants/roles";

let lastModalProps: RoleChangeModalProps | null = null;

jest.mock(
  "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/_components/RoleChangeModal",
  () => ({
    RoleChangeModal: (props: RoleChangeModalProps) => {
      lastModalProps = props;
      return <div data-testid="role-change-modal" />;
    },
  }),
);

type ClientFetchArgs = [string, { method: string; body: string }];

const clientFetchMock = jest.fn<Promise<unknown>, ClientFetchArgs>();

jest.mock("src/hooks/useClientFetch", () => ({
  useClientFetch: (_message: string) => ({
    clientFetch: clientFetchMock,
  }),
}));

const routerRefreshMock = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: routerRefreshMock,
  }),
}));

interface RoleOption {
  value: string;
  label: string;
}

describe("RoleManager", () => {
  const organizationId = "org-123";
  const userId = "user-1";

  const roleOptions: RoleOption[] = [
    { value: "role-1", label: "Admin" },
    { value: "role-2", label: "Viewer" },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    lastModalProps = null;
  });

  it("renders a select with the current role selected", () => {
    render(
      <RoleManager
        organizationId={organizationId}
        userId={userId}
        currentRoleId="role-1"
        roleOptions={roleOptions}
      />,
    );

    const select = screen.getByTestId("Select");

    expect(select).toBeInTheDocument();
    expect((select as HTMLSelectElement).value).toBe("role-1");
  });

  it("opens the confirmation modal with the correct nextRoleName when a different role is selected", () => {
    render(
      <RoleManager
        organizationId={organizationId}
        userId={userId}
        currentRoleId="role-1"
        roleOptions={roleOptions}
      />,
    );

    const select = screen.getByTestId("Select");

    fireEvent.change(select, { target: { value: "role-2" } });

    expect(lastModalProps).not.toBeNull();
    if (!lastModalProps) {
      throw new Error("Modal props not set");
    }

    expect(lastModalProps.nextRoleName).toBe("Viewer");
    expect(lastModalProps.isSubmitting).toBe(false);
  });

  it("does not commit the change when the modal cancel handler is called", () => {
    render(
      <RoleManager
        organizationId={organizationId}
        userId={userId}
        currentRoleId="role-1"
        roleOptions={roleOptions}
      />,
    );

    const select = screen.getByTestId("Select");

    fireEvent.change(select, { target: { value: "role-2" } });

    expect(lastModalProps).not.toBeNull();
    if (!lastModalProps) {
      throw new Error("Modal props not set");
    }

    lastModalProps.onCancel();

    expect(clientFetchMock).not.toHaveBeenCalled();
    expect(routerRefreshMock).not.toHaveBeenCalled();
  });

  it("calls clientFetch, updates the selected value, and refreshes the page when the modal confirm handler is called", async () => {
    clientFetchMock.mockResolvedValueOnce({});

    render(
      <RoleManager
        organizationId={organizationId}
        userId={userId}
        currentRoleId="role-1"
        roleOptions={roleOptions}
      />,
    );

    const select = screen.getByTestId("Select");

    fireEvent.change(select, { target: { value: "role-2" } });

    expect(lastModalProps).not.toBeNull();
    if (!lastModalProps) {
      throw new Error("Modal props not set");
    }

    lastModalProps.onConfirm();

    await waitFor(() => {
      expect(clientFetchMock).toHaveBeenCalledTimes(1);
    });

    const [url, options] = clientFetchMock.mock.calls[0];

    expect(url).toBe(
      `/api/user/organizations/${organizationId}/users/${userId}`,
    );
    expect(options).toEqual({
      method: "PUT",
      body: JSON.stringify({ role_ids: ["role-2"], is_external: false }),
    });

    expect((select as HTMLSelectElement).value).toBe("role-2");
    await waitFor(() => {
      expect(routerRefreshMock).toHaveBeenCalledTimes(1);
    });
  });

  it("sets errorMessage on the modal when clientFetch rejects", async () => {
    clientFetchMock.mockRejectedValueOnce(new Error("Server said no"));

    render(
      <RoleManager
        organizationId={organizationId}
        userId={userId}
        currentRoleId="role-1"
        roleOptions={roleOptions}
      />,
    );

    const select = screen.getByTestId("Select");

    fireEvent.change(select, { target: { value: "role-2" } });

    expect(lastModalProps).not.toBeNull();
    if (!lastModalProps) {
      throw new Error("Modal props not set");
    }

    lastModalProps.onConfirm();

    await waitFor(() => {
      expect(clientFetchMock).toHaveBeenCalledTimes(1);
    });

    // frontend - message
    expect(lastModalProps.errorMessage).toBe("errorState");
    // backend message - should not be surfaced
    expect(lastModalProps.errorMessage).not.toBe("Server said no");
    expect(routerRefreshMock).not.toHaveBeenCalled();
  });
  describe("switching to Collaborator", () => {
    const collaboratorRoleOptions: RoleOption[] = [
      { value: ORG_ADMIN_ROLE_ID, label: "Organization Admin" },
      { value: ORG_COLLABORATOR_ROLE_ID, label: "Collaborator" },
    ];

    const renderRoleManager = (currentRoleId: string) =>
      render(
        <RoleManager
          organizationId={organizationId}
          userId={userId}
          currentRoleId={currentRoleId}
          roleOptions={collaboratorRoleOptions}
        />,
      );

    it("sends the Collaborator role with the granular application roles", async () => {
      clientFetchMock.mockResolvedValueOnce({});
      renderRoleManager(ORG_ADMIN_ROLE_ID);

      fireEvent.change(screen.getByTestId("Select"), {
        target: { value: ORG_COLLABORATOR_ROLE_ID },
      });
      lastModalProps?.onConfirm();

      await waitFor(() => {
        expect(clientFetchMock).toHaveBeenCalledTimes(1);
      });
      const [, options] = clientFetchMock.mock.calls[0];
      expect(JSON.parse(options.body)).toEqual({
        role_ids: [
          ORG_COLLABORATOR_ROLE_ID,
          VIEW_APPLICATIONS_ROLE_ID,
          MODIFY_APPLICATIONS_ROLE_ID,
          SUBMIT_APPLICATIONS_ROLE_ID,
        ],
        is_external: false,
      });
    });

    it("doesn't send a request when the user is already a Collaborator", () => {
      renderRoleManager(ORG_COLLABORATOR_ROLE_ID);

      fireEvent.change(screen.getByTestId("Select"), {
        target: { value: ORG_COLLABORATOR_ROLE_ID },
      });

      expect(lastModalProps?.nextRoleName).toBe("");
      expect(clientFetchMock).not.toHaveBeenCalled();
    });
  });
});
