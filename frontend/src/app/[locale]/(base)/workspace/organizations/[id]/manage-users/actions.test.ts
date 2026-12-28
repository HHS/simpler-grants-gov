import { identity } from "lodash";
import { inviteUserAction } from "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/actions";
import { ActionErrorCode } from "src/types/generalTypes";

const getSessionMock = jest.fn();
const mockCreateInvitation = jest.fn();
const isFeatureEnabledMock = jest.fn();

jest.mock("src/services/auth/session", () => ({
  getSession: (): unknown => getSessionMock(),
}));

jest.mock("next-intl/server", () => ({
  getTranslations: () => identity,
}));

jest.mock("next/headers", () => ({
  cookies: () => Promise.resolve({}),
}));

jest.mock("src/services/featureFlags/FeatureFlagManager", () => ({
  featureFlagsManager: {
    isFeatureEnabled: (name: string): unknown => isFeatureEnabledMock(name),
  },
}));

jest.mock("src/services/fetch/fetchers/organizationsFetcher", () => ({
  inviteUserToOrganization: (token: unknown, data: unknown) =>
    mockCreateInvitation(token, data) as unknown,
}));

describe("user profile form action", () => {
  afterEach(() => {
    jest.resetAllMocks();
  });
  it("returns validation warning if email is missing", async () => {
    getSessionMock.mockResolvedValue({ token: "logged in", user_id: "1" });
    const inviteFormData = new FormData();
    inviteFormData.append("role", "populated");
    const result = await inviteUserAction(
      null,
      inviteFormData,
      "1",
      "generic error message",
    );
    expect(result.validationErrors).toEqual({
      email: ["Invalid input: expected string, received null"],
    });
  });
  it("returns validation warning if last name is missing", async () => {
    getSessionMock.mockResolvedValue({ token: "logged in", user_id: "1" });
    const inviteFormData = new FormData();
    inviteFormData.append("email", "populated");
    const result = await inviteUserAction(
      null,
      inviteFormData,
      "1",
      "generic error message",
    );
    expect(result.validationErrors).toEqual({
      role: ["Invalid input: expected string, received null"],
    });
  });
  it("returns error if not logged in", async () => {
    getSessionMock.mockResolvedValue({ token: null });
    const inviteFormData = new FormData();
    const result = await inviteUserAction(
      null,
      inviteFormData,
      "1",
      "generic error message",
    );
    expect(result.errorMessage).toEqual("Not logged in");
    expect(result.errorCode).toEqual(ActionErrorCode.AUTH_REQUIRED);
  });
  it("returns result of update on success", async () => {
    getSessionMock.mockResolvedValue({ token: "logged in", user_id: "1" });
    mockCreateInvitation.mockImplementation((data) => {
      return { ...data, organization_invitation_id: "fun_id" } as unknown;
    });

    const inviteFormData = new FormData();
    inviteFormData.append("email", "an email");
    inviteFormData.append("role", "smith");

    const result = await inviteUserAction(
      null,
      inviteFormData,
      "1",
      "generic error message",
    );
    expect(result.data).toEqual({
      email: "an email",
      roleId: ["smith"],
      organization_invitation_id: "fun_id",
      organizationId: "1",
    });
    expect(result.invitationCreated).toEqual("fun_id");
  });
  it("returns API error when applicable", async () => {
    getSessionMock.mockResolvedValue({ token: "logged in", user_id: "1" });
    mockCreateInvitation.mockRejectedValue(new Error("fake error"));

    const inviteFormData = new FormData();
    inviteFormData.append("email", "an email");
    inviteFormData.append("role", "smith");

    const result = await inviteUserAction(
      null,
      inviteFormData,
      "1",
      "generic error message",
    );
    expect(result.errorMessage).toEqual("generic error message: fake error");
    expect(result.errorCode).toBeUndefined();
  });
  describe("when external collaborators are enabled", () => {
    const inviteWithConfirmation = (confirmRole?: string) => {
      const inviteFormData = new FormData();
      inviteFormData.append("email", "an email");
      inviteFormData.append("role", "smith");
      if (confirmRole) {
        inviteFormData.append("confirmRole", confirmRole);
      }
      return inviteUserAction(
        null,
        inviteFormData,
        "1",
        "generic error message",
      );
    };

    beforeEach(() => {
      getSessionMock.mockResolvedValue({ token: "logged in", user_id: "1" });
      isFeatureEnabledMock.mockReturnValue(true);
    });

    it("checks the external collaborators flag", async () => {
      await inviteWithConfirmation("on");

      expect(isFeatureEnabledMock).toHaveBeenCalledWith(
        "enableExternalCollaborators",
      );
    });

    it("returns a validation error if the confirmation is not checked", async () => {
      const result = await inviteWithConfirmation();

      expect(result.validationErrors).toEqual({ confirmRole: ["confirmRole"] });
      expect(mockCreateInvitation).not.toHaveBeenCalled();
    });

    it("sends the invitation if the confirmation is checked", async () => {
      mockCreateInvitation.mockResolvedValue({
        organization_invitation_id: "fun_id",
      });

      const result = await inviteWithConfirmation("on");

      expect(result.validationErrors).toBeUndefined();
      expect(result.invitationCreated).toEqual("fun_id");
    });
  });
});
