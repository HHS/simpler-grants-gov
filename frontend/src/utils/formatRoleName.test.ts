import {
  MODIFY_APPLICATIONS_ROLE_ID,
  ORG_ADMIN_ROLE_ID,
  ORG_COLLABORATOR_ROLE_ID,
  VIEW_APPLICATIONS_ROLE_ID,
} from "src/constants/roles";
import type { UserRole } from "src/types/userTypes";
import { findBaseRole, formatRoleNames } from "src/utils/formatRoleName";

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

  it("returns undefined when roles is undefined", () => {
    expect(findBaseRole(undefined)).toBeUndefined();
  });

  it("returns the base role when it isn't the first role", () => {
    const collaborator = roleWithId(ORG_COLLABORATOR_ROLE_ID, "Collaborator");

    expect(
      findBaseRole([
        roleWithId(VIEW_APPLICATIONS_ROLE_ID, "View Applications"),
        collaborator,
        roleWithId(MODIFY_APPLICATIONS_ROLE_ID, "Modify Applications"),
      ]),
    ).toBe(collaborator);
  });

  it("returns the Admin role", () => {
    const admin = roleWithId(ORG_ADMIN_ROLE_ID, "Admin");

    expect(findBaseRole([admin])).toBe(admin);
  });

  it("returns undefined when there is no base role", () => {
    expect(
      findBaseRole([
        roleWithId(VIEW_APPLICATIONS_ROLE_ID, "View Applications"),
      ]),
    ).toBeUndefined();
  });
});
