// Types for the manage-permissions UI

export type ApplicationAccessScope = "all" | "selected";

export interface PermissionsApplication {
  applicationId: string;
  applicationName: string;
}

export interface ManagedUserPermissions {
  name: string;
  baseRoleId: string;
  roleName: string;
  isExternal: boolean;
  accessScope: ApplicationAccessScope;
  selectedApplicationIds: string[];
}

export type PermissionFormValues = Pick<
  ManagedUserPermissions,
  "accessScope" | "selectedApplicationIds" | "isExternal"
>;
