import {
  MODIFY_APPLICATIONS_ROLE_ID,
  ORG_ADMIN_ROLE_ID,
  ORG_COLLABORATOR_ROLE_ID,
  VIEW_APPLICATIONS_ROLE_ID,
} from "src/constants/roles";
import type { UserRole } from "src/types/userTypes";
import { findBaseRole, formatRoleNames } from "src/utils/roleUtils";

const loggerWarnMock = jest.fn();

jest.mock("src/services/logger/simplerLogger", () => ({
  logger: {
    warn: (...args: unknown[]) => {
      loggerWarnMock(...args);
    },
  },
}));

const role = (name: string): UserRole => ({
  role_name: name,
  role_id: "test-id",
  privileges: [],
});

describe("formatRoleNames", () => {
  it("returns empty string when roles is undefined", () => {
    expect(formatRoleNames(undefined)).toBe("");
  });

  it("returns empty string when roles is an empty array", () => {
    expect(formatRoleNames([])).toBe("");
  });

  it("formats a single role", () => {
    expect(formatRoleNames([role("Admin")])).toBe("Admin");
  });

  it("formats multiple roles separated by comma and space", () => {
    expect(
      formatRoleNames([role("Admin"), role("Editor"), role("Viewer")]),
    ).toBe("Admin, Editor, Viewer");
  });

  it("formats two roles", () => {
    expect(formatRoleNames([role("Admin"), role("User")])).toBe("Admin, User");
  });
});

describe("findBaseRole", () => {
  const roleWithId = (role_id: string, role_name: string): UserRole => ({
    role_id,
    role_name,
    privileges: [],
  });
  const admin = roleWithId(ORG_ADMIN_ROLE_ID, "Admin");
  const collaborator = roleWithId(ORG_COLLABORATOR_ROLE_ID, "Collaborator");
  const viewApplications = roleWithId(
    VIEW_APPLICATIONS_ROLE_ID,
    "View Applications",
  );
  const logContext = { organizationId: "org-1", userId: "user-1" };

  beforeEach(() => {
    loggerWarnMock.mockClear();
  });

  it("returns undefined without logging when roles is undefined", () => {
    expect(findBaseRole(undefined, logContext)).toBeUndefined();
    expect(loggerWarnMock).not.toHaveBeenCalled();
  });

  it("returns the base role when it isn't the first role", () => {
    expect(
      findBaseRole(
        [
          viewApplications,
          collaborator,
          roleWithId(MODIFY_APPLICATIONS_ROLE_ID, "Modify Applications"),
        ],
        logContext,
      ),
    ).toBe(collaborator);
    expect(loggerWarnMock).not.toHaveBeenCalled();
  });

  it("returns the Admin role", () => {
    expect(findBaseRole([admin], logContext)).toBe(admin);
    expect(loggerWarnMock).not.toHaveBeenCalled();
  });

  it("logs a warning when there is no base role", () => {
    expect(findBaseRole([viewApplications], logContext)).toBeUndefined();
    expect(loggerWarnMock).toHaveBeenCalledWith(
      { ...logContext, baseRoleIds: [] },
      "User does not have exactly one base role",
    );
  });

  it("logs a warning and returns the first base role when there is more than one", () => {
    expect(findBaseRole([admin, collaborator], logContext)).toBe(admin);
    expect(loggerWarnMock).toHaveBeenCalledWith(
      {
        ...logContext,
        baseRoleIds: [ORG_ADMIN_ROLE_ID, ORG_COLLABORATOR_ROLE_ID],
      },
      "User does not have exactly one base role",
    );
  });
});
