import { ORGANIZATION_BASE_ROLE_IDS } from "src/constants/roles";
import { UserRole } from "src/types/userTypes";

export function formatRoleNames(roles?: UserRole[]): string {
  if (!roles || roles.length === 0) {
    return "";
  }

  return roles.map((role) => role.role_name).join(", ");
}

// Collaborators also hold granular application roles, so the first role isn't
// always the base role. Returns the user's Admin, Member or Collaborator role.
export function findBaseRole(roles?: UserRole[]): UserRole | undefined {
  return roles?.find(({ role_id }) =>
    ORGANIZATION_BASE_ROLE_IDS.includes(role_id),
  );
}
