// Placeholder data for the manage-permissions UI. Replace with data from the
// API once the page is wired up to live endpoints.

export type ApplicationAccessScope = "all" | "selected";

export interface PermissionsApplication {
  applicationId: string;
  applicationName: string;
}

export interface ManagedUserPermissions {
  name: string;
  roleName: string;
  // Display placeholders until the API provides who changed the role and when
  roleLastUpdatedBy: string;
  roleLastUpdatedAt: string;
  isExternal: boolean;
  accessScope: ApplicationAccessScope;
  selectedApplicationIds: string[];
}

export const mockManagedUserPermissions: ManagedUserPermissions = {
  name: "Susie Sales",
  roleName: "Collaborator",
  roleLastUpdatedBy: "Jane Doe",
  roleLastUpdatedAt: "November 10, 2026 at 3:15 PM",
  isExternal: false,
  accessScope: "all",
  selectedApplicationIds: [],
};
