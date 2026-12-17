import { UnauthorizedError } from "src/errors";
import {
  getOrganizationApplications,
  getOrganizationDetails,
  getOrganizationLegacyUsers,
  getOrganizationPendingInvitations,
  getOrganizationRoles,
  getOrganizationUsers,
  getUserOrganizations,
  inviteUserToOrganization,
  removeOrganizationUser,
  updateOrganizationUserRoles,
} from "src/services/fetch/fetchers/organizationsFetcher";
import {
  OrganizationInvitationStatus,
  OrganizationLegacyUserStatus,
} from "src/types/userTypes";

type FetchArgs = {
  subPath: string;
  additionalHeaders: Record<string, string>;
  body?: unknown;
};

type FetchResponse = {
  ok: boolean;
  status: number;
  json: () => unknown;
};

type FetchImpl = (args: FetchArgs) => FetchResponse;

type FetchWithMethodFn = (type: string) => FetchImpl;

const fetchOrganizationMock = jest.fn<FetchResponse, [FetchArgs]>();
const fetchOrganizationWithMethodMock = jest.fn<FetchImpl, [string]>();

const fetchUserMock = jest.fn<FetchResponse, [FetchArgs]>();
const fetchUserWithMethodMock = jest.fn<FetchImpl, [string]>();

type GetSessionFn = () => Promise<unknown>;

const mockGetSession = jest.fn<ReturnType<GetSessionFn>, []>();

jest.mock("src/services/fetch/fetchers/fetchers", () => {
  const mocked: {
    fetchOrganizationWithMethod: FetchWithMethodFn;
    fetchUserWithMethod: FetchWithMethodFn;
  } = {
    fetchOrganizationWithMethod: (type: string) =>
      fetchOrganizationWithMethodMock(type),
    fetchUserWithMethod: (type: string) => fetchUserWithMethodMock(type),
  };
  return mocked;
});

jest.mock("src/services/auth/session", () => {
  const mocked: { getSession: GetSessionFn } = {
    getSession: () => mockGetSession(),
  };
  return mocked;
});

describe("getOrganizationDetails", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls fetchOrganizationWithMethod as expected and returns json result", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });
    fetchOrganizationMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({ data: { fake: "org" } }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    const result = await getOrganizationDetails("org-123");

    expect(result).toEqual({ fake: "org" });
    expect(fetchOrganizationWithMethodMock).toHaveBeenCalledWith("GET");
    expect(fetchOrganizationMock).toHaveBeenCalledWith({
      subPath: "org-123",
    });
  });
});

describe("getUserOrganizations", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls fetchUserWithMethod as expected and returns json result", async () => {
    fetchUserMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({ data: [{ fake: "org" }] }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);

    const result = await getUserOrganizations("user-1");

    expect(result).toEqual([{ fake: "org" }]);
    expect(fetchUserWithMethodMock).toHaveBeenCalledWith("GET");
    expect(fetchUserMock).toHaveBeenCalledWith({
      subPath: "user-1/organizations",
    });
  });
});

describe("getOrganizationUsers", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls fetchOrganizationWithMethod as expected and returns json result", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });
    fetchOrganizationMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({ data: [{ fake: "user" }] }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    const result = await getOrganizationUsers("org-123");

    expect(result).toEqual([{ fake: "user" }]);
    expect(fetchOrganizationWithMethodMock).toHaveBeenCalledWith("POST");
    expect(fetchOrganizationMock).toHaveBeenCalledWith({
      subPath: "org-123/users",
      body: {
        pagination: {
          page_offset: 1,
          page_size: 5000,
          sort_order: [
            {
              order_by: "email",
              sort_direction: "ascending",
            },
          ],
        },
      },
    });
  });
});

describe("getOrganizationRoles", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls fetchOrganizationWithMethod as expected and returns json result", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });

    fetchOrganizationMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({ data: [{ fake: "role" }] }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    const result = await getOrganizationRoles("org-123");

    expect(result).toEqual([{ fake: "role" }]);
    expect(fetchOrganizationWithMethodMock).toHaveBeenCalledWith("POST");
    expect(fetchOrganizationMock).toHaveBeenCalledWith({
      subPath: "org-123/roles/list",
    });
  });
});

describe("getOrganizationApplications", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls fetchOrganizationWithMethod as expected and returns json result", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });

    fetchOrganizationMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({
        data: [{ application_id: "app-1", application_name: "Application 1" }],
      }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    const result = await getOrganizationApplications("org-123");

    expect(result).toEqual([
      { application_id: "app-1", application_name: "Application 1" },
    ]);
    expect(fetchOrganizationWithMethodMock).toHaveBeenCalledWith("POST");
    expect(fetchOrganizationMock).toHaveBeenCalledWith({
      subPath: "org-123/applications/list",
    });
  });
});

describe("inviteUserToOrganization", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls fetchOrganizationWithMethod as expected and returns json result", async () => {
    fetchOrganizationMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({ data: { fake: "invite-record" } }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    const result = await inviteUserToOrganization({
      organizationId: "org-123",
      roleId: ["role-1", "role-2"],
      email: "test@example.com",
    });

    expect(result).toEqual({ fake: "invite-record" });
    expect(fetchOrganizationWithMethodMock).toHaveBeenCalledWith("POST");
    expect(fetchOrganizationMock).toHaveBeenCalledWith({
      subPath: "org-123/invitations",
      body: {
        invitee_email: "test@example.com",
        role_ids: ["role-1", "role-2"],
      },
    });
  });
});

describe("getOrganizationPendingInvitations", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls fetchOrganizationWithMethod as expected and returns json result", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });
    fetchOrganizationMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({ data: [{ fake: "pending-invite" }] }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    const result = await getOrganizationPendingInvitations("org-123");

    expect(result).toEqual([{ fake: "pending-invite" }]);
    expect(fetchOrganizationWithMethodMock).toHaveBeenCalledWith("POST");
    expect(fetchOrganizationMock).toHaveBeenCalledWith({
      subPath: "org-123/invitations/list",
      body: {
        filters: {
          status: {
            one_of: [OrganizationInvitationStatus.Pending],
          },
        },
      },
    });
  });

  it("sorts returned pending invitations by invitee_email ascending and case-insensitive", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });
    fetchOrganizationMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({
        data: [
          { invitee_email: "zeta@example.com" },
          { invitee_email: "Alpha@example.com" },
          { invitee_email: "beta@example.com" },
        ],
      }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    const result = await getOrganizationPendingInvitations("org-123");

    expect(result).toEqual([
      { invitee_email: "Alpha@example.com" },
      { invitee_email: "beta@example.com" },
      { invitee_email: "zeta@example.com" },
    ]);
  });
});

describe("updateOrganizationUserRoles", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls fetchOrganizationWithMethod as expected and returns json result", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });

    fetchOrganizationMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({ data: { fake: "updated-user" } }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    const result = await updateOrganizationUserRoles("org-123", "user-1", [
      "role-1",
      "role-2",
    ]);

    expect(result).toEqual({ fake: "updated-user" });
    expect(fetchOrganizationWithMethodMock).toHaveBeenCalledWith("PUT");
    expect(fetchOrganizationMock).toHaveBeenCalledWith({
      subPath: "org-123/users/user-1",
      body: {
        role_ids: ["role-1", "role-2"],
      },
    });
  });

  it("sends is_external when it's provided", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });

    fetchOrganizationMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({ data: { fake: "updated-user" } }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    await updateOrganizationUserRoles("org-123", "user-1", ["role-1"], false);

    expect(fetchOrganizationMock).toHaveBeenCalledWith({
      subPath: "org-123/users/user-1",
      body: {
        role_ids: ["role-1"],
        is_external: false,
      },
    });
  });

  it("sends individual_application_roles when they're provided", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });

    fetchOrganizationMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({ data: { fake: "updated-user" } }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    await updateOrganizationUserRoles("org-123", "user-1", ["role-1"], true, [
      { application_id: "app-1", role_ids: ["role-2"] },
    ]);

    expect(fetchOrganizationMock).toHaveBeenCalledWith({
      subPath: "org-123/users/user-1",
      body: {
        role_ids: ["role-1"],
        is_external: true,
        individual_application_roles: [
          { application_id: "app-1", role_ids: ["role-2"] },
        ],
      },
    });
  });
});

describe("removeOrganizationUser", () => {
  afterEach(() => jest.resetAllMocks());

  it("throws UnauthorizedError when API responds 401", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });

    fetchOrganizationMock.mockReturnValue({
      ok: false,
      status: 401,
      json: () => ({ message: "No active session for removing users." }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    await expect(
      removeOrganizationUser("org-123", "user-1"),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("attaches status to the thrown Error when API responds 403", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });

    fetchOrganizationMock.mockReturnValue({
      ok: false,
      status: 403,
      json: () => ({ message: "You cannot remove this user (simulated)." }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    await removeOrganizationUser("org-123", "user-1").catch((error) => {
      expect(error).toBeInstanceOf(Error);
      expect((error as { status?: number }).status).toBe(403);
    });
  });

  [400, 403, 500].forEach((statusCode) => {
    it(`throws an Error with status ${statusCode} for non-401 responses`, async () => {
      mockGetSession.mockResolvedValue({ token: "faketoken" });

      fetchOrganizationMock.mockReturnValue({
        ok: false,
        status: statusCode,
        json: () => ({ message: "Simulated error" }),
      });
      fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

      await removeOrganizationUser("org-123", "user-1").catch((error) => {
        expect(error).toBeInstanceOf(Error);
        expect((error as { status?: number }).status).toBe(statusCode);
      });
    });
  });

  it("bubbles up unexpected errors from fetchOrganizationWithMethod", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });

    fetchOrganizationWithMethodMock.mockImplementation(() => {
      throw new Error("Network error");
    });

    try {
      await removeOrganizationUser("org-123", "user-1");
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toBe("Network error");
    }
  });
});

describe("getOrganizationLegacyUsers", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls getOrganizationLegacyUsers as expected and returns json result", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken" });
    fetchOrganizationMock.mockReturnValue({
      ok: true,
      status: 200,
      json: () => ({ data: [{ fake: "legacy-user" }] }),
    });
    fetchOrganizationWithMethodMock.mockReturnValue(fetchOrganizationMock);

    const result = await getOrganizationLegacyUsers("org-123");

    expect(result).toEqual([{ fake: "legacy-user" }]);
    expect(fetchOrganizationWithMethodMock).toHaveBeenCalledWith("POST");
    expect(fetchOrganizationMock).toHaveBeenCalledWith({
      subPath: "org-123/legacy-users",
      body: {
        filters: {
          status: {
            one_of: [
              OrganizationLegacyUserStatus.Available,
              OrganizationLegacyUserStatus.Member,
              OrganizationLegacyUserStatus.PendingInvitation,
            ],
          },
        },
        pagination: {
          page_offset: 1,
          page_size: 5000,
          sort_order: [
            {
              order_by: "email",
              sort_direction: "ascending",
            },
          ],
        },
      },
    });
  });
});
