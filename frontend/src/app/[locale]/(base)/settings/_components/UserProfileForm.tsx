"use client";

import { userProfileAction } from "src/app/[locale]/(base)/settings/actions";
import {
  UserDetailWithProfile,
  UserProfileValidationErrors,
} from "src/types/userTypes";

import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";
import {
  Alert,
  AlertHeading,
  AlertText,
  Button,
  FormGroup,
  Label,
  TextInput,
} from "@trussworks/react-uswds";

import { ConditionalFormActionError } from "src/components/core/forms/ConditionalFormActionError";
import { RequiredFieldIndicator } from "src/components/core/RequiredFieldIndicator";
import { USWDSIcon } from "src/components/core/USWDSIcon";

const UserProfileValidationError =
  ConditionalFormActionError<UserProfileValidationErrors>;

// note that the userDetails passed in from the user details fetch via the parent
// does nest the user profile information within a profile object, but the
// response from the update call does not, resulting in dealing with
// two different data shapes here.
export function UserProfileForm({
  userDetails,
}: {
  userDetails: UserDetailWithProfile;
}) {
  const t = useTranslations("Settings");

  const [state, formAction, isPending] = useActionState(userProfileAction, {
    validationErrors: {},
  });

  const firstName = state.data?.first_name || userDetails.profile?.first_name;
  const lastName = state.data?.last_name || userDetails.profile?.last_name;
  const isMissingName = !firstName || !lastName;

  // Create a key suffix that changes when state.data is updated (after form submission)
  // This forces inputs to remount with new defaultValue when validation fails
  const formDataKey = state.data
    ? `${state.data.first_name || ""}-${state.data.middle_name || ""}-${state.data.last_name || ""}`
    : "initial";

  // Dispatch event when profile is successfully updated
  useEffect(() => {
    if (state?.success) {
      window.dispatchEvent(new CustomEvent("userProfileUpdated"));
    }
  }, [state?.success]);

  return (
    <>
      {state?.errorMessage && (
        <Alert type="warning" validation>
          <AlertHeading level="h2">{t("errorHeading")}</AlertHeading>
          {state?.errorMessage}
        </Alert>
      )}
      {state?.success && (
        <Alert type="success">
          <AlertHeading level="h2">{t("successHeading")}</AlertHeading>
        </Alert>
      )}
      {isMissingName && (
        <Alert type="error">
          <AlertHeading level="h2">{t("profileIncomplete")}</AlertHeading>
          {state.validationErrors?.firstName ||
          state.validationErrors?.lastName ? (
            <ul>
              {state.validationErrors?.firstName && (
                <li>{t("firstNameRequired")}</li>
              )}
              {state.validationErrors?.lastName && (
                <li>{t("lastNameRequired")}</li>
              )}
            </ul>
          ) : (
            <AlertText>{t("addFullNameDescription")}</AlertText>
          )}
        </Alert>
      )}
      <h2>{t("contactInfoHeading")}</h2>
      <p>
        {t.rich("contactInfoBody", {
          link: (chunk) => (
            <a href="https://login.gov" target="_blank">
              {chunk}
            </a>
          ),
        })}
      </p>
      <form action={formAction}>
        <FormGroup error={!!state.validationErrors?.firstName}>
          <Label htmlFor="firstName">
            <span>{t("inputs.firstName")}</span>
            <RequiredFieldIndicator> *</RequiredFieldIndicator>
          </Label>
          <p className="text-base-dark margin-top-0">
            {t("requiredForProfile")}
          </p>
          <UserProfileValidationError
            fieldName="firstName"
            errors={state.validationErrors}
          />
          <TextInput
            key={`firstName-${formDataKey}`}
            id="firstName"
            name="firstName"
            type="text"
            defaultValue={
              state.data?.first_name || userDetails.profile?.first_name
            }
          />
        </FormGroup>
        <FormGroup>
          <Label htmlFor="middle-name">{t("inputs.middleName")}</Label>
          <TextInput
            key={`middleName-${formDataKey}`}
            id="middle-name"
            name="middleName"
            type="text"
            defaultValue={
              state.data?.middle_name || userDetails.profile?.middle_name
            }
          />
        </FormGroup>
        <FormGroup error={!!state.validationErrors?.lastName}>
          <Label htmlFor="lastName">
            <span>{t("inputs.lastName")}</span>
            <RequiredFieldIndicator> *</RequiredFieldIndicator>
          </Label>
          <p className="text-base-dark margin-top-0">
            {t("requiredForProfile")}
          </p>
          <UserProfileValidationError
            fieldName="lastName"
            errors={state.validationErrors}
          />
          <TextInput
            key={`lastName-${formDataKey}`}
            id="lastName"
            name="lastName"
            type="text"
            defaultValue={
              state.data?.last_name || userDetails.profile?.last_name
            }
          />
        </FormGroup>
        <FormGroup>
          <Label htmlFor="email">{t("inputs.email")}</Label>
          <TextInput
            id="email"
            name="email"
            type="text"
            defaultValue={userDetails.email}
            disabled
          />
        </FormGroup>
        <Button type="submit" disabled={isPending} className="margin-top-4">
          {!isPending && (
            <USWDSIcon
              name="check_circle"
              className="margin-right-05"
              aria-hidden="true"
            />
          )}
          {t(isPending ? "pending" : "save")}
        </Button>
      </form>
    </>
  );
}
