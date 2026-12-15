import { ORGANIZATION_BASE_ROLE_IDS } from "src/constants/roles";
import { logger } from "src/services/logger/simplerLogger";
import { UserRole } from "src/types/userTypes";

export function formatRoleNames(roles?: UserRole[]): string {
  if (!roles || roles.length === 0) {
    return "";
  }

  return roles.map((role) => role.role_name).join(", ");
}

export type BaseRoleLogContext = {
  organizationId?: string;
  userId?: string;
};

// Collaborators also hold granular application roles, so the first role isn't
// always the base role. Returns the user's Admin, Member or Collaborator role.
// Every user should have exactly one, and the API doesn't check this when
// returning roles, so a warning is logged when a user has none or more than one.
export function findBaseRole(
  roles?: UserRole[],
  logContext: BaseRoleLogContext = {},
): UserRole | undefined {
  // No roles yet, such as a loading placeholder row
  if (!roles) {
    return undefined;
  }

  const baseRoles = roles.filter(({ role_id }) =>
    ORGANIZATION_BASE_ROLE_IDS.includes(role_id),
  );
  if (baseRoles.length !== 1) {
    logger.warn(
      {
        ...logContext,
        baseRoleIds: baseRoles.map(({ role_id }) => role_id),
      },
      "User does not have exactly one base role",
    );
  }
  return baseRoles[0];
}
