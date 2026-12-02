import { RoleDefinition } from "./userTypes";

// item in POST /organizations/:organization_id/applications/list response data
export type OrganizationApplicationListItem = {
  application_id: string;
  application_name: string;
};

export type OrganizationInviteRecord = {
  organization_invitation_id: string;
  organization_id: string;
  invitee_email: string;
  status: string; // can be limited
  roles: RoleDefinition[];
  expires_at?: Date;
  created_at?: Date;
};
