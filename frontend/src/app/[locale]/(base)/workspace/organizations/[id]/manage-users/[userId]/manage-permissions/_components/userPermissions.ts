import { COLLABORATOR_GRANULAR_ROLE_IDS } from "src/constants/roles";
import { OrganizationUserRoles } from "src/types/organizationTypes";
import { BaseRoleLogContext, findBaseRole } from "src/utils/roleUtils";

import { ManagedUserPermissions } from "./mockPermissionsData";

type LoadedPermissions = Pick<
  ManagedUserPermissions,
  "roleName" | "isExternal" | "accessScope" | "selectedApplicationIds"
>;

// Maps the user roles response to the values the permissions page shows.
// Granular application roles granted organization-wide mean access to all
// applications; otherwise access is limited to the applications the user
// holds individual roles on.
export const toManagedUserPermissions = (
  { roles, individual_application_roles, is_external }: OrganizationUserRoles,
  logContext: BaseRoleLogContext,
): LoadedPermissions => {
  const baseRole = findBaseRole(roles, logContext);
  const hasOrganizationWideAccess = roles.some(({ role_id }) =>
    COLLABORATOR_GRANULAR_ROLE_IDS.includes(role_id),
  );

  return {
    roleName: baseRole?.role_name ?? "",
    isExternal: is_external,
    accessScope: hasOrganizationWideAccess ? "all" : "selected",
    selectedApplicationIds: hasOrganizationWideAccess
      ? []
      : individual_application_roles.map(
          ({ application_id }) => application_id,
        ),
  };
};
