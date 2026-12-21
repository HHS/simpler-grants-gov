import {
  APPLICATION_ACCESS_ROLE_IDS,
  COLLABORATOR_GRANULAR_ROLE_IDS,
  ORG_COLLABORATOR_ROLE_ID,
  SUBMIT_APPLICATIONS_ROLE_ID,
} from "src/constants/roles";
import {
  IndividualApplicationRoleGrant,
  OrganizationUserRoles,
} from "src/types/organizationTypes";
import { BaseRoleLogContext, findBaseRole } from "src/utils/roleUtils";
import { formatFullName } from "src/utils/userNameUtils";

import {
  ManagedUserPermissions,
  PermissionFormValues,
} from "./PermissionsTypes";

export type UpdateUserPermissionsRequest = {
  role_ids: string[];
  individual_application_roles: IndividualApplicationRoleGrant[];
  is_external: boolean;
};

// Maps the user roles response to the values the permissions page shows.
// The name falls back to the user's email when they have no profile.
// View or Modify granted organization-wide mean access to all applications;
// otherwise access is limited to the applications the user holds individual
// roles on. Submit is ignored here because it is held organization-wide in
// both cases.
export const toManagedUserPermissions = (
  {
    user,
    roles,
    individual_application_roles,
    is_external,
  }: OrganizationUserRoles,
  logContext: BaseRoleLogContext,
): ManagedUserPermissions => {
  const baseRole = findBaseRole(roles, logContext);
  const hasOrganizationWideAccess = roles.some(({ role_id }) =>
    APPLICATION_ACCESS_ROLE_IDS.includes(role_id),
  );

  return {
    // formatFullName returns a space for a missing profile, so check it first
    name: (user.profile && formatFullName(user.profile)) || user.email || "",
    baseRoleId: baseRole?.role_id ?? "",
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

// Role IDs sent at the organization level. A Collaborator always gets Submit
// organization-wide. With access to all applications they also get View and
// Modify organization-wide. Other base roles are sent on their own.
const getOrganizationRoleIds = (
  baseRoleId: string,
  hasAllApplications: boolean,
): string[] => {
  if (baseRoleId !== ORG_COLLABORATOR_ROLE_ID) {
    return [baseRoleId];
  }
  return hasAllApplications
    ? [baseRoleId, ...COLLABORATOR_GRANULAR_ROLE_IDS]
    : [baseRoleId, SUBMIT_APPLICATIONS_ROLE_ID];
};

// Builds the PUT body for a save. Submit is always granted organization-wide
// (see getOrganizationRoleIds). A Collaborator with access to all
// applications gets no per-application roles. With limited access, each
// selected application gets View and Modify. Selections that are no longer in
// the organization's application list are dropped.
export const toUpdateUserPermissionsRequest = (
  baseRoleId: string,
  { accessScope, selectedApplicationIds, isExternal }: PermissionFormValues,
  availableApplicationIds: string[],
): UpdateUserPermissionsRequest => {
  const hasAllApplications = accessScope === "all";

  return {
    role_ids: getOrganizationRoleIds(baseRoleId, hasAllApplications),
    individual_application_roles: hasAllApplications
      ? []
      : selectedApplicationIds
          .filter((applicationId) =>
            availableApplicationIds.includes(applicationId),
          )
          .map((applicationId) => ({
            application_id: applicationId,
            role_ids: [...APPLICATION_ACCESS_ROLE_IDS],
          })),
    is_external: isExternal,
  };
};
