import { render, screen } from "@testing-library/react";
import { identity } from "lodash";
import OrganizationsPage from "src/app/[locale]/(base)/workspace/organizations/page";
import {
  InternalServerError,
  MissingAuthError,
  UnauthorizedError,
} from "src/errors";
import { localeParams } from "src/utils/testing/intlMocks";

import { ReactNode } from "react";

const mockGetSession = jest.fn();
const mockGetUserPrivileges = jest.fn();
const mockGetUserOrganizations = jest.fn();

jest.mock("react", () => ({
  ...jest.requireActual<typeof import("react")>("react"),
  use: jest.fn(() => ({
    locale: "en",
  })),
}));

jest.mock("next-intl/server", () => ({
  getTranslations: () => identity,
  setRequestLocale: identity,
}));

jest.mock("src/services/auth/session", () => ({
  getSession: (): unknown => mockGetSession(),
}));

jest.mock("src/services/fetch/fetchers/userFetcher", () => ({
  getUserPrivileges: (...args: unknown[]): unknown =>
    mockGetUserPrivileges(...args),
}));

jest.mock("src/services/fetch/fetchers/organizationsFetcher", () => ({
  getUserOrganizations: (...args: unknown[]): unknown =>
    mockGetUserOrganizations(...args),
}));

jest.mock("src/components/core/AuthenticationGate", () => ({
  AuthenticationGate: ({ children }: { children: ReactNode }) => children,
}));

jest.mock("src/components/core/Breadcrumbs", () => ({
  __esModule: true,
  default: () => <nav data-testid="mock-breadcrumbs" />,
}));

jest.mock("src/components/core/UnauthenticatedMessage", () => ({
  UnauthenticatedMessage: () => <div>SHARED SIGNED OUT MESSAGE</div>,
}));

jest.mock("src/components/organizations/UserOrganizationsList", () => ({
  UserOrganizationsList: () => <div>USER ORGANIZATIONS LIST</div>,
}));

describe("Organizations", () => {
  beforeEach(() => {
    mockGetSession.mockResolvedValue({ token: "session-token", user_id: "1" });
    mockGetUserPrivileges.mockResolvedValue({});
    mockGetUserOrganizations.mockResolvedValue([]);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("renders the user's organizations", async () => {
    render(await OrganizationsPage({ params: localeParams }));

    expect(screen.getByText("USER ORGANIZATIONS LIST")).toBeInTheDocument();
    expect(
      screen.queryByText("SHARED SIGNED OUT MESSAGE"),
    ).not.toBeInTheDocument();
  });

  it("renders the shared signed-out message when there is no session", async () => {
    mockGetSession.mockResolvedValue(null);

    render(await OrganizationsPage({ params: localeParams }));

    expect(screen.getByText("SHARED SIGNED OUT MESSAGE")).toBeInTheDocument();
    expect(mockGetUserOrganizations).not.toHaveBeenCalled();
  });

  it.each([
    ["missing", new MissingAuthError()],
    ["rejected", new UnauthorizedError("unauthorized")],
  ])(
    "renders the shared signed-out message when authentication is %s",
    async (_label, authenticationError) => {
      mockGetUserPrivileges.mockRejectedValue(authenticationError);

      render(await OrganizationsPage({ params: localeParams }));

      expect(screen.getByText("SHARED SIGNED OUT MESSAGE")).toBeInTheDocument();
      expect(screen.queryByTestId("alert")).not.toBeInTheDocument();
    },
  );

  it("still renders the error alert for other errors", async () => {
    mockGetUserOrganizations.mockRejectedValue(
      new InternalServerError("server error"),
    );

    render(await OrganizationsPage({ params: localeParams }));

    expect(screen.getByTestId("alert")).toBeVisible();
    expect(
      screen.queryByText("SHARED SIGNED OUT MESSAGE"),
    ).not.toBeInTheDocument();
  });
});
