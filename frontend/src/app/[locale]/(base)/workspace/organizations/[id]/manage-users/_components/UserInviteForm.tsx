"use client";

import {
  inviteUserAction,
  OrganizationInviteValidationErrors,
} from "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/actions";
import { usePrevious } from "src/hooks/usePrevious";
import { UserRole } from "src/types/userTypes";

import { useTranslations } from "next-intl";
import {
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Alert,
  Button,
  Checkbox,
  FormGroup,
  Grid,
  Label,
  Select,
  TextInput,
} from "@trussworks/react-uswds";

import { ConditionalFormActionError } from "src/components/core/forms/ConditionalFormActionError";
import { RequiredFieldIndicator } from "src/components/core/RequiredFieldIndicator";
import { USWDSIcon } from "src/components/core/USWDSIcon";

const OrganizationInviteValidationError =
  ConditionalFormActionError<OrganizationInviteValidationErrors>;

// in order to pass the organizationId into the form action call
export const inviteUserActionForOrganization =
  (organizationId: string, errorMessage: string) =>
  (_prevState: unknown, formData: FormData) =>
    inviteUserAction(_prevState, formData, organizationId, errorMessage);

export const RoleOptions = ({
  roles,
  placeholder,
}: {
  roles: UserRole[];
  placeholder: string;
}) => {
  const roleOptions = roles.map((role) => (
    <option key={role.role_id} value={role.role_id}>
      {role.role_name}
    </option>
  ));
  return [
    <option key="default" value="">
      {placeholder}
    </option>,
  ].concat(roleOptions);
};

export function UserInviteButton({
  success = false,
  disabled = false,
  label,
  className = "tablet:margin-top-0 margin-top-4",
}: {
  success?: boolean;
  disabled?: boolean;
  label: string;
  className?: string;
}) {
  const t = useTranslations("ManageUsers.inviteUser.button");
  if (success) {
    return (
      <div
        className={`${className} margin-right-1 padding-y-1 padding-x-3 display-inline-flex flex-align-center`}
      >
        <USWDSIcon
          className="usa-icon margin-right-05 margin-left-neg-05"
          name="check_circle_outline"
          key="success-icon"
        />
        {t("success")}
      </div>
    );
  }
  return (
    <Button disabled={disabled} type="submit" className={className}>
      <USWDSIcon
        className="usa-icon margin-right-05 margin-left-neg-05"
        name="send"
        key="send-icon"
      />
      {label}
    </Button>
  );
}

export function UserInviteForm({
  organizationId,
  roles,
  externalCollaboratorsEnabled = false,
}: {
  organizationId: string;
  roles: UserRole[];
  externalCollaboratorsEnabled?: boolean;
}) {
  // handle form action and state (server action)
  const t = useTranslations("ManageUsers.inviteUser");

  const [showSuccess, setShowSuccess] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string | undefined>();
  const [roleConfirmed, setRoleConfirmed] = useState(false);

  const inviteUser = useMemo(
    () => inviteUserActionForOrganization(organizationId, t("errorMessage")),
    [organizationId, t],
  );

  const [formState, formAction, isPending] = useActionState(inviteUser, {});

  const onRoleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setSelectedRole(e.target.value);
    },
    [],
  );

  const previousInvitation = usePrevious(formState.invitationCreated);

  useEffect(() => {
    if (
      formState.invitationCreated &&
      formState.invitationCreated !== previousInvitation
    ) {
      // TODO #9633
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowSuccess(true);
      setSelectedRole(undefined);
      setRoleConfirmed(false);
      setTimeout(() => setShowSuccess(false), 3000);
    }
    if (formState.errorMessage) {
      setSelectedRole(undefined);
    }
  }, [formState.invitationCreated, formState.errorMessage, previousInvitation]);

  const inputsDisabled = isPending || showSuccess;
  const labelClassName = externalCollaboratorsEnabled ? "text-bold" : "";
  // Wider fields on tablet so the role hint doesn't wrap and push the select down
  const fieldColumns = externalCollaboratorsEnabled
    ? ({ tablet: { col: 6 }, desktop: { col: 4 } } as const)
    : ({ tablet: { col: 4 } } as const);

  const inviteButton = (
    <UserInviteButton
      disabled={inputsDisabled}
      success={showSuccess}
      label={
        externalCollaboratorsEnabled
          ? t("externalCollaborators.button")
          : t("button.label")
      }
      className={externalCollaboratorsEnabled ? "margin-top-4" : undefined}
    />
  );

  return (
    <>
      {formState?.errorMessage && (
        <Alert
          heading={t("errorHeading")}
          headingLevel="h2"
          type="warning"
          validation
        >
          {formState?.errorMessage}
        </Alert>
      )}
      <form action={formAction}>
        <Grid row gap="md">
          <Grid {...fieldColumns}>
            <FormGroup error={!!formState.validationErrors?.email}>
              <Label htmlFor="inviteUser-email" className={labelClassName}>
                {externalCollaboratorsEnabled ? (
                  t("externalCollaborators.inputs.email.label")
                ) : (
                  <>
                    {t("inputs.email.label")}
                    <RequiredFieldIndicator> *</RequiredFieldIndicator>
                  </>
                )}
              </Label>
              {externalCollaboratorsEnabled && (
                <span className="usa-hint" id="inviteUser-email-hint">
                  {t("externalCollaborators.inputs.email.hint")}
                  <RequiredFieldIndicator> *</RequiredFieldIndicator>
                </span>
              )}
              <OrganizationInviteValidationError
                fieldName="email"
                errors={formState.validationErrors}
              />
              <TextInput
                name="email"
                id="inviteUser-email"
                type="email"
                placeholder={
                  externalCollaboratorsEnabled
                    ? undefined
                    : t("inputs.email.placeholder")
                }
                aria-describedby={
                  externalCollaboratorsEnabled
                    ? "inviteUser-email-hint"
                    : undefined
                }
                disabled={inputsDisabled}
              />
            </FormGroup>
          </Grid>
          <Grid {...fieldColumns}>
            <FormGroup error={!!formState.validationErrors?.role}>
              <Label htmlFor="inviteUser-role" className={labelClassName}>
                {externalCollaboratorsEnabled
                  ? t("externalCollaborators.inputs.role.label")
                  : t("inputs.role.label")}
                <RequiredFieldIndicator> *</RequiredFieldIndicator>
              </Label>
              {externalCollaboratorsEnabled && (
                <span className="usa-hint" id="inviteUser-role-hint">
                  {t("externalCollaborators.inputs.role.hint")}
                </span>
              )}
              <OrganizationInviteValidationError
                fieldName="role"
                errors={formState.validationErrors}
              />
              <Select
                name="role"
                id="inviteUser-role"
                aria-describedby={
                  externalCollaboratorsEnabled
                    ? "inviteUser-role-hint"
                    : undefined
                }
                disabled={inputsDisabled}
                onChange={onRoleChange}
                value={selectedRole}
              >
                <RoleOptions
                  roles={roles}
                  placeholder={
                    externalCollaboratorsEnabled
                      ? t("externalCollaborators.inputs.role.placeholder")
                      : t("inputs.role.placeholder")
                  }
                />
              </Select>
            </FormGroup>
          </Grid>
          {!externalCollaboratorsEnabled && (
            <Grid tablet={{ col: 4 }} className="flex-align-self-end">
              {inviteButton}
            </Grid>
          )}
        </Grid>
        {externalCollaboratorsEnabled && (
          // Lines the content up with the email and role fields (design review)
          <div style={{ maxWidth: "700px" }}>
            <div className="margin-top-4">
              <p>
                {t.rich(
                  "externalCollaborators.roleDescriptions.administrator",
                  {
                    strong: (chunks) => <strong>{chunks}</strong>,
                  },
                )}
              </p>
              <p>
                {t.rich("externalCollaborators.roleDescriptions.collaborator", {
                  strong: (chunks) => <strong>{chunks}</strong>,
                })}
              </p>
            </div>
            <FormGroup
              className="margin-top-5"
              error={!!formState.validationErrors?.confirmRole}
            >
              <h4 className="margin-top-0 margin-bottom-1">
                {t("externalCollaborators.confirmation.heading")}
              </h4>
              <OrganizationInviteValidationError
                fieldName="confirmRole"
                errors={formState.validationErrors}
              />
              <Checkbox
                id="inviteUser-confirm-role"
                name="confirmRole"
                label={t("externalCollaborators.confirmation.label")}
                aria-describedby="inviteUser-confirm-role-note"
                checked={roleConfirmed}
                onChange={(e) => setRoleConfirmed(e.target.checked)}
                disabled={inputsDisabled}
              />
              <p
                className="font-sans-xs margin-left-4 margin-bottom-0"
                id="inviteUser-confirm-role-note"
              >
                {t("externalCollaborators.confirmation.note")}
              </p>
            </FormGroup>
            {inviteButton}
          </div>
        )}
      </form>
    </>
  );
}
