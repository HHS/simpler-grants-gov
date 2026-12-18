// Types for the manage-permissions UI, plus placeholder display data the API
// doesn't provide yet.

export type ApplicationAccessScope = "all" | "selected";

export interface PermissionsApplication {
  applicationId: string;
  applicationName: string;
}

export interface ManagedUserPermissions {
  name: string;
  baseRoleId: string;
  roleName: string;
  // Display placeholders until the API provides who changed the role and when
  roleLastUpdatedBy: string;
  roleLastUpdatedAt: string;
  isExternal: boolean;
  accessScope: ApplicationAccessScope;
  selectedApplicationIds: string[];
}

// The user roles endpoint doesn't return the user's name or role history yet
export type PermissionFormValues = Pick<
  ManagedUserPermissions,
  "accessScope" | "selectedApplicationIds" | "isExternal"
>;

export const mockManagedUserDisplay: Pick<
  ManagedUserPermissions,
  "name" | "roleLastUpdatedBy" | "roleLastUpdatedAt"
> = {
  name: "Susie Sales",
  roleLastUpdatedBy: "Jane Doe",
  roleLastUpdatedAt: "November 10, 2026 at 3:15 PM",
};
