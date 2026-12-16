"use server";

import { getSession } from "src/services/auth/session";
import { featureFlagsManager } from "src/services/featureFlags/FeatureFlagManager";
import { inviteUserToOrganization } from "src/services/fetch/fetchers/organizationsFetcher";
import { logger } from "src/services/logger/simplerLogger";
import { ActionErrorCode } from "src/types/generalTypes";
import { OrganizationInviteRecord } from "src/types/organizationTypes";
import { z } from "zod";

import { getTranslations } from "next-intl/server";
import { cookies } from "next/headers";

export type OrganizationInviteValidationErrors = {
  email?: string[];
  role?: string[];
  confirmRole?: string[];
};

export type OrganizationInviteResponse = {
  data?: OrganizationInviteRecord;
  errorMessage?: string;
  errorCode?: ActionErrorCode;
  validationErrors?: OrganizationInviteValidationErrors;
  invitationCreated?: string; // organization invitation id of created invitation
};

const validateInviteUserAction = async (formData: FormData) => {
  const t = await getTranslations("ManageUsers.inviteUser.validationErrors");
  const requireRoleConfirmation = featureFlagsManager.isFeatureEnabled(
    "enableExternalCollaborators",
    await cookies(),
  );
  const baseSchema = z.object({
    email: z.string().min(1, { message: t("email") }),
    role: z.string().min(1, { message: t("role") }),
  });
  // An unchecked checkbox is not sent with the form data
  const schema = requireRoleConfirmation
    ? baseSchema.extend({
        confirmRole: z.literal("on", { message: t("confirmRole") }),
      })
    : baseSchema;

  const validatedFields = schema.safeParse({
    email: formData.get("email"),
    role: formData.get("role"),
    confirmRole: formData.get("confirmRole"),
  });

  // Return early if the form data is invalid (server side validation!)
  if (!validatedFields.success) {
    return validatedFields.error.flatten().fieldErrors;
  }
};

export const inviteUserAction = async (
  _prevState: unknown,
  formData: FormData,
  organizationId: string,
  genericErrorMessage: string,
): Promise<OrganizationInviteResponse> => {
  const session = await getSession();

  if (!session || !session.token || !session.user_id) {
    return {
      errorMessage: "Not logged in",
      errorCode: ActionErrorCode.AUTH_REQUIRED,
    };
  }

  const validationErrors = await validateInviteUserAction(formData);
  if (validationErrors) {
    return {
      validationErrors,
    };
  }

  const requestData = {
    email: formData.get("email") as string,
    roleId: [formData.get("role") as string],
    organizationId,
  };

  let inviteUserResponse: OrganizationInviteRecord;
  try {
    inviteUserResponse = await inviteUserToOrganization(requestData);

    return {
      data: inviteUserResponse,
      invitationCreated: inviteUserResponse.organization_invitation_id,
    };
  } catch (e) {
    const typedError = e as Error;
    logger.error(
      { err: typedError, organizationId },
      "Error inviting user to org",
    );
    return {
      errorMessage: `${genericErrorMessage}: ${typedError.message}`,
    };
  }
};
