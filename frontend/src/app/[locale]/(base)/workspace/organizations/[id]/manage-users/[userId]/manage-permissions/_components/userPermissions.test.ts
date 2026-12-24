import {
  MODIFY_APPLICATIONS_ROLE_ID,
  ORG_ADMIN_ROLE_ID,
  ORG_COLLABORATOR_ROLE_ID,
  SUBMIT_APPLICATIONS_ROLE_ID,
  VIEW_APPLICATIONS_ROLE_ID,
} from "src/constants/roles";

import {
  toManagedUserPermissions,
  toUpdateUserPermissionsRequest,
} from "./userPermissions";

const GRANULAR_ROLE_IDS = [
  VIEW_APPLICATIONS_ROLE_ID,
  MODIFY_APPLICATIONS_ROLE_ID,
  SUBMIT_APPLICATIONS_ROLE_ID,
];

const role = (role_id: string, role_name: string) => ({
  role_id,
  role_name,
  privileges: [],
});

const user = {
  user_id: "user-1",
  email: "taylor@example.com",
  profile: { first_name: "Taylor", middle_name: null, last_name: "Reed" },
};

const logContext = { organizationId: "org-1", userId: "user-1" };

describe("toManagedUserPermissions", () => {
  it("returns the user's name and base role", () => {
    expect(
      toManagedUserPermissions(
        {
          user,
          roles: [
            role(ORG_COLLABORATOR_ROLE_ID, "Collaborator"),
            role(VIEW_APPLICATIONS_ROLE_ID, "View Applications"),
          ],
          individual_application_roles: [],
          is_external: false,
        },
        logContext,
      ),
    ).toEqual({
      name: "Taylor Reed",
      baseRoleId: ORG_COLLABORATOR_ROLE_ID,
      roleName: "Collaborator",
      isExternal: false,
      accessScope: "all",
      selectedApplicationIds: [],
    });
  });

  it("falls back to the user's email when they have no profile", () => {
    expect(
      toManagedUserPermissions(
        {
          user: { ...user, profile: null },
          roles: [role(ORG_COLLABORATOR_ROLE_ID, "Collaborator")],
          individual_application_roles: [],
          is_external: false,
        },
        logContext,
      ).name,
    ).toBe("taylor@example.com");
  });

  it("loads limited access when Submit is the only granular role granted organization-wide", () => {
    expect(
      toManagedUserPermissions(
        {
          user,
          roles: [
            role(ORG_COLLABORATOR_ROLE_ID, "Collaborator"),
            role(SUBMIT_APPLICATIONS_ROLE_ID, "Submit Applications"),
          ],
          individual_application_roles: [
            {
              application_id: "app-1",
              roles: [
                role(VIEW_APPLICATIONS_ROLE_ID, "View Applications"),
                role(MODIFY_APPLICATIONS_ROLE_ID, "Modify Applications"),
              ],
            },
          ],
          is_external: false,
        },
        logContext,
      ),
    ).toMatchObject({
      accessScope: "selected",
      selectedApplicationIds: ["app-1"],
    });
  });

  it("loads access to all applications when View and Modify are granted organization-wide", () => {
    expect(
      toManagedUserPermissions(
        {
          user,
          roles: [
            role(ORG_COLLABORATOR_ROLE_ID, "Collaborator"),
            role(VIEW_APPLICATIONS_ROLE_ID, "View Applications"),
            role(MODIFY_APPLICATIONS_ROLE_ID, "Modify Applications"),
            role(SUBMIT_APPLICATIONS_ROLE_ID, "Submit Applications"),
          ],
          individual_application_roles: [],
          is_external: false,
        },
        logContext,
      ),
    ).toMatchObject({ accessScope: "all", selectedApplicationIds: [] });
  });
});

describe("toUpdateUserPermissionsRequest", () => {
  const availableApplicationIds = ["app-1", "app-2"];

  it("grants a Collaborator all three granular roles organization-wide when access is set to all", () => {
    expect(
      toUpdateUserPermissionsRequest(
        ORG_COLLABORATOR_ROLE_ID,
        {
          accessScope: "all",
          // hidden selections aren't sent
          selectedApplicationIds: ["app-1"],
          isExternal: true,
        },
        availableApplicationIds,
      ),
    ).toEqual({
      role_ids: [ORG_COLLABORATOR_ROLE_ID, ...GRANULAR_ROLE_IDS],
      individual_application_roles: [],
      is_external: true,
    });
  });

  it("grants Submit organization-wide and View and Modify on each selected application when access is limited", () => {
    expect(
      toUpdateUserPermissionsRequest(
        ORG_COLLABORATOR_ROLE_ID,
        {
          accessScope: "selected",
          selectedApplicationIds: ["app-2", "removed-app"],
          isExternal: false,
        },
        availableApplicationIds,
      ),
    ).toEqual({
      role_ids: [ORG_COLLABORATOR_ROLE_ID, SUBMIT_APPLICATIONS_ROLE_ID],
      individual_application_roles: [
        {
          application_id: "app-2",
          role_ids: [VIEW_APPLICATIONS_ROLE_ID, MODIFY_APPLICATIONS_ROLE_ID],
        },
      ],
      is_external: false,
    });
  });

  it.each(["all", "selected"] as const)(
    "always includes Submit at the organization level when access is %s",
    (accessScope) => {
      const request = toUpdateUserPermissionsRequest(
        ORG_COLLABORATOR_ROLE_ID,
        { accessScope, selectedApplicationIds: ["app-1"], isExternal: false },
        availableApplicationIds,
      );

      expect(request.role_ids).toContain(SUBMIT_APPLICATIONS_ROLE_ID);
    },
  );

  it("never grants Submit on a selected application", () => {
    const request = toUpdateUserPermissionsRequest(
      ORG_COLLABORATOR_ROLE_ID,
      {
        accessScope: "selected",
        selectedApplicationIds: ["app-1", "app-2"],
        isExternal: false,
      },
      availableApplicationIds,
    );

    expect(request.individual_application_roles).toHaveLength(2);
    request.individual_application_roles.forEach(({ role_ids }) => {
      expect(role_ids).not.toContain(SUBMIT_APPLICATIONS_ROLE_ID);
    });
  });

  it("only adds organization-level granular roles for a Collaborator", () => {
    expect(
      toUpdateUserPermissionsRequest(
        ORG_ADMIN_ROLE_ID,
        { accessScope: "all", selectedApplicationIds: [], isExternal: false },
        availableApplicationIds,
      ).role_ids,
    ).toEqual([ORG_ADMIN_ROLE_ID]);
  });
});
