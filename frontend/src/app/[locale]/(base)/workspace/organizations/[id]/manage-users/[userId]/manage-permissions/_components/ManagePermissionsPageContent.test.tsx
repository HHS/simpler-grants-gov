import { render, screen } from "@testing-library/react";
import {
  MODIFY_APPLICATIONS_ROLE_ID,
  ORG_COLLABORATOR_ROLE_ID,
  SUBMIT_APPLICATIONS_ROLE_ID,
  VIEW_APPLICATIONS_ROLE_ID,
} from "src/constants/roles";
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
    warn: jest.fn(),
  },
}));

jest.mock("src/app/[locale]/(base)/error/page", () => ({
  __esModule: true,
  default: () => <div data-testid="top-level-error" />,
}));

const getOrganizationDetailsMock = jest.fn();

jest.mock("src/services/fetch/fetchers/organizationsFetcher", () => ({
  getOrganizationDetails: (...args: unknown[]) =>
    getOrganizationDetailsMock(...args) as unknown,
}));

type Breadcrumb = { title: string; path?: string };

const breadcrumbsMock = jest.fn<void, [{ breadcrumbList: Breadcrumb[] }]>();

jest.mock("src/components/core/Breadcrumbs", () => ({
  __esModule: true,
  default: (props: { breadcrumbList: Breadcrumb[] }) => {
    breadcrumbsMock(props);
    return <nav data-testid="breadcrumbs" />;
  },
}));

const organizationBreadcrumbTitle = () =>
  breadcrumbsMock.mock.calls[0][0].breadcrumbList[2].title;

const updatePermissionsFormMock = jest.fn<void, [unknown]>();

jest.mock("./UpdatePermissionsForm", () => ({
  UpdatePermissionsForm: (props: unknown) => {
    updatePermissionsFormMock(props);
    return <div data-testid="update-permissions-form" />;
  },
}));

const organizationId = "org-1";
const userId = "user-1";

const collaboratorRole = {
  role_id: ORG_COLLABORATOR_ROLE_ID,
  role_name: "Collaborator",
  privileges: [],
};

const targetUser = {
  user_id: userId,
  email: "taylor@example.com",
  profile: { first_name: "Taylor", middle_name: null, last_name: "Reed" },
};

const granularRole = (role_id: string, role_name: string) => ({
  role_id,
  role_name,
  privileges: [],
});

// the user is External, so the heading test can check it isn't added to the name
const userRolesResource: FetchedResource = {
  statusCode: 200,
  data: {
    user: targetUser,
    roles: [collaboratorRole],
    individual_application_roles: [
      {
        application_id: "app-2",
        roles: [granularRole(VIEW_APPLICATIONS_ROLE_ID, "View Applications")],
      },
    ],
    is_external: true,
  },
};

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
  organizationUserRoles: FetchedResource | null | undefined = userRolesResource,
): AuthorizedData => ({
  fetchedResources: {
    ...(organizationApplicationsList && { organizationApplicationsList }),
    ...(organizationUserRoles && { organizationUserRoles }),
  },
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
    await ManagePermissionsPageContent({
      organizationId,
      userId,
      authorizedData,
    }),
  );

describe("ManagePermissionsPageContent", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getOrganizationDetailsMock.mockResolvedValue({
      sam_gov_entity: { legal_business_name: "Fred's Fabric Hut" },
    });
  });

  it("renders the page when the user can manage organization members", async () => {
    await renderContent(authorizedDataWith({}));

    expect(
      screen.getByRole("heading", { level: 1, name: /pageHeading/ }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("current-permissions")).toBeInTheDocument();
    expect(screen.getByTestId("update-permissions-form")).toBeInTheDocument();
    expect(screen.getByTestId("InPageNavigation")).toBeInTheDocument();
  });

  it("shows the organization name in the breadcrumb", async () => {
    await renderContent(authorizedDataWith({}));

    expect(getOrganizationDetailsMock).toHaveBeenCalledWith(organizationId);
    expect(organizationBreadcrumbTitle()).toBe("Fred's Fabric Hut");
  });

  it("falls back to a generic breadcrumb when the organization can't be loaded", async () => {
    getOrganizationDetailsMock.mockRejectedValueOnce(new Error("fetch failed"));

    await renderContent(authorizedDataWith({}));

    expect(organizationBreadcrumbTitle()).toBe("breadcrumbOrganization");
    expect(screen.getByTestId("update-permissions-form")).toBeInTheDocument();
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
        resource: "organization applications list",
        statusCode: 404,
        error: "not found",
      },
      "Not found while retrieving manage permissions resource",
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
        resource: "organization applications list",
        statusCode: 500,
        error: "server exploded",
      },
      "Error retrieving manage permissions resource",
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

  it("loads limited application access from the user's individual application roles", async () => {
    await renderContent(authorizedDataWith({}));

    expect(updatePermissionsFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        initialValues: {
          accessScope: "selected",
          selectedApplicationIds: ["app-2"],
          isExternal: true,
        },
      }),
    );
    expect(screen.getByTestId("current-permissions")).toBeInTheDocument();
  });

  it("loads access to all applications when granular roles are granted organization-wide", async () => {
    await renderContent(
      authorizedDataWith({}, undefined, {
        statusCode: 200,
        data: {
          user: targetUser,
          roles: [
            collaboratorRole,
            granularRole(VIEW_APPLICATIONS_ROLE_ID, "View Applications"),
            granularRole(MODIFY_APPLICATIONS_ROLE_ID, "Modify Applications"),
            granularRole(SUBMIT_APPLICATIONS_ROLE_ID, "Submit Applications"),
          ],
          individual_application_roles: [],
          is_external: false,
        },
      }),
    );

    expect(updatePermissionsFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        initialValues: {
          accessScope: "all",
          selectedApplicationIds: [],
          isExternal: false,
        },
      }),
    );
  });

  it("calls notFound and logs when the user roles return a 404", async () => {
    await expect(
      renderContent(
        authorizedDataWith({}, undefined, {
          statusCode: 404,
          error: "user not found",
        }),
      ),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(loggerErrorMock).toHaveBeenCalledWith(
      {
        organizationId,
        userId,
        resource: "organization user roles",
        statusCode: 404,
        error: "user not found",
      },
      "Not found while retrieving manage permissions resource",
    );
  });

  it.each([422, 500])(
    "renders the top level error and logs when the user roles return a %i",
    async (statusCode) => {
      await renderContent(
        authorizedDataWith({}, undefined, { statusCode, error: "failed" }),
      );

      expect(screen.getByTestId("top-level-error")).toBeInTheDocument();
      expect(
        screen.queryByTestId("update-permissions-form"),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("current-permissions"),
      ).not.toBeInTheDocument();
      expect(loggerErrorMock).toHaveBeenCalledWith(
        {
          organizationId,
          userId,
          resource: "organization user roles",
          statusCode,
          error: "failed",
        },
        "Error retrieving manage permissions resource",
      );
    },
  );

  it("renders the top level error when the user roles resource is missing", async () => {
    await renderContent(authorizedDataWith({}, undefined, null));

    expect(screen.getByTestId("top-level-error")).toBeInTheDocument();
    expect(
      screen.queryByTestId("update-permissions-form"),
    ).not.toBeInTheDocument();
  });

  it("throws if it isn't wrapped in AuthorizationGate", async () => {
    await expect(renderContent()).rejects.toThrow(
      "ManagePermissionsPageContent must be wrapped in AuthorizationGate",
    );
  });
});
