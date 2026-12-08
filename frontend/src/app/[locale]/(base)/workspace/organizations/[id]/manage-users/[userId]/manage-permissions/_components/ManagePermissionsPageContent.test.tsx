import { render, screen } from "@testing-library/react";
import { AuthorizedData, FetchedResource } from "src/types/authTypes";

import { ManagePermissionsPageContent } from "./ManagePermissionsPageContent";

jest.mock("next-intl/server", () => ({
  getTranslations: () => Promise.resolve((key: string) => key),
}));

const notFoundMock = jest.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

jest.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

const loggerErrorMock = jest.fn<void, unknown[]>();

jest.mock("src/services/logger/simplerLogger", () => ({
  logger: {
    error: (...args: unknown[]) => loggerErrorMock(...args),
  },
}));

jest.mock("src/app/[locale]/(base)/error/page", () => ({
  __esModule: true,
  default: () => <div data-testid="top-level-error" />,
}));

jest.mock("src/components/core/Breadcrumbs", () => ({
  __esModule: true,
  default: () => <nav data-testid="breadcrumbs" />,
}));

// the user is External, so the heading test can check it isn't added to the name
jest.mock("./mockPermissionsData", () => {
  const actual = jest.requireActual<typeof import("./mockPermissionsData")>(
    "./mockPermissionsData",
  );
  return {
    ...actual,
    mockManagedUserPermissions: {
      ...actual.mockManagedUserPermissions,
      isExternal: true,
    },
  };
});

const updatePermissionsFormMock = jest.fn<void, [unknown]>();

jest.mock("./UpdatePermissionsForm", () => ({
  UpdatePermissionsForm: (props: unknown) => {
    updatePermissionsFormMock(props);
    return <div data-testid="update-permissions-form" />;
  },
}));

const organizationId = "org-1";

const applicationsListResource: FetchedResource = {
  statusCode: 200,
  data: [
    { application_id: "app-1", application_name: "First Application" },
    { application_id: "app-2", application_name: "Second Application" },
  ],
};

const authorizedDataWith = (
  privilegeResult: Partial<AuthorizedData["confirmedPrivileges"][number]>,
  // null omits the resource entirely; undefined falls back to the happy path
  organizationApplicationsList:
    FetchedResource | null | undefined = applicationsListResource,
): AuthorizedData => ({
  fetchedResources: organizationApplicationsList
    ? { organizationApplicationsList }
    : {},
  confirmedPrivileges: [
    {
      resourceId: organizationId,
      resourceType: "organization",
      privilege: "manage_org_members",
      authorized: true,
      ...privilegeResult,
    },
  ],
});

const renderContent = async (authorizedData?: AuthorizedData) =>
  render(
    await ManagePermissionsPageContent({ organizationId, authorizedData }),
  );

describe("ManagePermissionsPageContent", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the page when the user can manage organization members", async () => {
    await renderContent(authorizedDataWith({}));

    expect(
      screen.getByRole("heading", { level: 1, name: /pageHeading/ }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("current-permissions")).toBeInTheDocument();
    expect(screen.getByTestId("update-permissions-form")).toBeInTheDocument();
    expect(screen.getByTestId("InPageNavigation")).toBeInTheDocument();
    expect(screen.getByTestId("role-last-updated")).toHaveTextContent(
      "roleLastUpdated",
    );
  });

  it("passes applications from the fetched resource to the form", async () => {
    await renderContent(authorizedDataWith({}));

    expect(updatePermissionsFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        applications: [
          { applicationId: "app-1", applicationName: "First Application" },
          { applicationId: "app-2", applicationName: "Second Application" },
        ],
      }),
    );
  });

  it("never adds the External label to the user's name", async () => {
    await renderContent(authorizedDataWith({}));

    expect(screen.getByRole("heading", { level: 1 })).not.toHaveTextContent(
      /external/i,
    );
  });

  it("shows the unauthorized message when the privilege check fails", async () => {
    await renderContent(authorizedDataWith({ authorized: false }));

    expect(screen.getByText("unauthorized")).toBeInTheDocument();
    expect(
      screen.queryByTestId("update-permissions-form"),
    ).not.toBeInTheDocument();
  });

  it("shows the unauthorized message when the privilege is for another organization", async () => {
    await renderContent(authorizedDataWith({ resourceId: "other-org" }));

    expect(screen.getByText("unauthorized")).toBeInTheDocument();
    expect(
      screen.queryByTestId("update-permissions-form"),
    ).not.toBeInTheDocument();
  });

  it("calls notFound and logs when the applications list returns a 404", async () => {
    await expect(
      renderContent(
        authorizedDataWith({}, { statusCode: 404, error: "not found" }),
      ),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFoundMock).toHaveBeenCalled();
    expect(loggerErrorMock).toHaveBeenCalledWith(
      {
        organizationId,
        statusCode: 404,
        error: "not found",
      },
      "Organization not found while retrieving organization applications list",
    );
  });

  it("renders the top level error and logs when the applications list fails", async () => {
    await renderContent(
      authorizedDataWith({}, { statusCode: 500, error: "server exploded" }),
    );

    expect(screen.getByTestId("top-level-error")).toBeInTheDocument();
    expect(
      screen.queryByTestId("update-permissions-form"),
    ).not.toBeInTheDocument();
    expect(loggerErrorMock).toHaveBeenCalledWith(
      {
        organizationId,
        statusCode: 500,
        error: "server exploded",
      },
      "Error retrieving organization applications list",
    );
  });

  it("renders the top level error when the applications list resource is missing", async () => {
    await renderContent(authorizedDataWith({}, null));

    expect(screen.getByTestId("top-level-error")).toBeInTheDocument();
    expect(
      screen.queryByTestId("update-permissions-form"),
    ).not.toBeInTheDocument();
    expect(loggerErrorMock).toHaveBeenCalled();
  });

  it("throws if it isn't wrapped in AuthorizationGate", async () => {
    await expect(renderContent()).rejects.toThrow(
      "ManagePermissionsPageContent must be wrapped in AuthorizationGate",
    );
  });
});
