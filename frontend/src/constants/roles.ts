// Matches the static role IDs in api/src/constants/static_role_values.py.
// Static role IDs are the same in every environment.
export const ORG_ADMIN_ROLE_ID = "446bafb9-41ee-46ac-8584-889aedcd5142";
export const ORG_COLLABORATOR_ROLE_ID = "1850d6f8-588d-4d0e-a65a-753d4ca005b1";
export const VIEW_APPLICATIONS_ROLE_ID = "ce52a5ae-704f-42ce-85ae-ce79d2587ea2";
export const MODIFY_APPLICATIONS_ROLE_ID =
  "5a90ec3f-dd41-468d-96f6-9db31ea8610b";
export const SUBMIT_APPLICATIONS_ROLE_ID =
  "40a03a19-c0c2-425e-90aa-63cff3b5d73f";

// A user holds exactly one of these at the organization level
export const ORGANIZATION_BASE_ROLE_IDS = [
  ORG_ADMIN_ROLE_ID,
  ORG_COLLABORATOR_ROLE_ID,
];

// Granted across the organization when a user is switched to Collaborator
export const COLLABORATOR_GRANULAR_ROLE_IDS = [
  VIEW_APPLICATIONS_ROLE_ID,
  MODIFY_APPLICATIONS_ROLE_ID,
  SUBMIT_APPLICATIONS_ROLE_ID,
];

// The roles that decide which applications a Collaborator can work on. Granted
// organization-wide they mean access to all applications, otherwise they are
// granted on each selected application. Submit is not one of them: it is
// granted at the organization level regardless of application access.
export const APPLICATION_ACCESS_ROLE_IDS = [
  VIEW_APPLICATIONS_ROLE_ID,
  MODIFY_APPLICATIONS_ROLE_ID,
];
