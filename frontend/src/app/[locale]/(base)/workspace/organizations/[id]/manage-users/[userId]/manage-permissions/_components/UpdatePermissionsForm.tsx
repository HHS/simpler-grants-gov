"use client";

import { useClientFetch } from "src/hooks/useClientFetch";

import { useTranslations } from "next-intl";
import { useNavigationGuard } from "next-navigation-guard";
import { useRouter } from "next/navigation";
import { createRef, FormEvent, useEffect, useRef, useState } from "react";
import {
  Alert,
  AlertText,
  Button,
  Checkbox,
  Fieldset,
  Form,
  ModalRef,
  Radio,
} from "@trussworks/react-uswds";

import { ApplicationPicker } from "./ApplicationPicker";
import { ConfirmPermissionsModal } from "./ConfirmPermissionsModal";
import {
  ApplicationAccessScope,
  PermissionFormValues,
  PermissionsApplication,
} from "./mockPermissionsData";
import { useSaveError } from "./SaveErrorAlert";
import { toUpdateUserPermissionsRequest } from "./userPermissions";

interface UpdatePermissionsFormProps {
  organizationId: string;
  userId: string;
  baseRoleId: string;
  initialValues: PermissionFormValues;
  applications: PermissionsApplication[];
}

// Selections are kept while "all" is chosen so they come back if the user
// switches to "selected" again, and are cleared once the save goes through.
const clearHiddenSelections = (
  values: PermissionFormValues,
): PermissionFormValues => ({
  ...values,
  selectedApplicationIds:
    values.accessScope === "selected" ? values.selectedApplicationIds : [],
});

export const UpdatePermissionsForm = ({
  organizationId,
  userId,
  baseRoleId,
  initialValues,
  applications,
}: UpdatePermissionsFormProps) => {
  const t = useTranslations("ManagePermissions.updatePermissions");
  const router = useRouter();
  const { clientFetch } = useClientFetch<unknown>(
    "Error updating user permissions",
  );

  const [values, setValues] = useState<PermissionFormValues>(initialValues);
  // Any change marks the page dirty, even one that ends up matching the
  // saved values. Only a successful save clears it.
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  // SimplerModal is opened through a ref object. Created once with useState so
  // it stays the same across renders.
  const [confirmModalRef] = useState(() => createRef<ModalRef>());
  const [showSelectionError, setShowSelectionError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { setShowSaveError } = useSaveError();
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const refreshAfterSaveRef = useRef(false);

  // Limiting access needs at least one application, unless the organization
  // has none to choose from. Only IDs that are still in the list count.
  const isSelectionMissing =
    values.accessScope === "selected" &&
    applications.length > 0 &&
    !applications.some(({ applicationId }) =>
      values.selectedApplicationIds.includes(applicationId),
    );

  useNavigationGuard({
    enabled: hasUnsavedChanges,
    confirm: () => window.confirm(t("unsavedChangesWarning")),
  });

  // The navigation guard also intercepts router.refresh, so Current
  // Permissions is reloaded only after the render that turns the guard off.
  useEffect(() => {
    if (!refreshAfterSaveRef.current || hasUnsavedChanges) return;
    refreshAfterSaveRef.current = false;
    router.refresh();
  }, [hasUnsavedChanges, router]);

  const updateValues = (
    update: (current: PermissionFormValues) => PermissionFormValues,
  ) => {
    setValues(update);
    setHasUnsavedChanges(true);
    setShowSaveSuccess(false);
  };

  const setAccessScope = (accessScope: ApplicationAccessScope) =>
    updateValues((current) => ({ ...current, accessScope }));

  const toggleApplication = (applicationId: string, checked: boolean) =>
    updateValues((current) => ({
      ...current,
      selectedApplicationIds: checked
        ? [...current.selectedApplicationIds, applicationId]
        : current.selectedApplicationIds.filter((id) => id !== applicationId),
    }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSelectionMissing) {
      setShowSelectionError(true);
      document
        .getElementById(`application-${applications[0].applicationId}`)
        ?.focus();
      return;
    }
    confirmModalRef.current?.toggleModal(undefined, true);
  };

  // One PUT per save. The edits stay in the form until the API confirms the
  // update, so a failed save can be retried without losing them. The error is
  // shown in the alert at the top of the page.
  const confirmSave = async () => {
    setIsSaving(true);
    setShowSaveError(false);
    try {
      await clientFetch(
        `/api/user/organizations/${organizationId}/users/${userId}`,
        {
          method: "PUT",
          body: JSON.stringify(
            toUpdateUserPermissionsRequest(
              baseRoleId,
              values,
              applications.map(({ applicationId }) => applicationId),
            ),
          ),
        },
      );
      setValues(clearHiddenSelections(values));
      setHasUnsavedChanges(false);
      setShowSaveSuccess(true);
      refreshAfterSaveRef.current = true;
      confirmModalRef.current?.toggleModal(undefined, false);
    } catch (error) {
      console.error("Failed to update user permissions", error);
      setShowSaveError(true);
      confirmModalRef.current?.toggleModal(undefined, false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section
      id="update-permissions"
      tabIndex={-1}
      data-testid="update-permissions"
    >
      <h2 className="font-sans-xl margin-top-0 margin-bottom-3">
        {t("heading")}
      </h2>
      <Form onSubmit={handleSubmit} large className="maxw-full">
        <h3 className="margin-bottom-1">{t("submissionHeading")}</h3>
        <p className="margin-top-1 margin-bottom-5">
          {t("submissionDescription")}
        </p>

        <h3 className="margin-bottom-1">{t("accessLegend")}</h3>
        <p className="margin-top-1 maxw-tablet">{t("accessDescription")}</p>
        <Fieldset legend={t("accessLegend")} legendStyle="srOnly">
          <Radio
            id="application-access-all"
            name="applicationAccess"
            value="all"
            label={<span className="text-bold">{t("accessAll")}</span>}
            labelDescription={t("accessAllDescription")}
            checked={values.accessScope === "all"}
            onChange={() => setAccessScope("all")}
          />
          <Radio
            id="application-access-selected"
            name="applicationAccess"
            value="selected"
            label={<span className="text-bold">{t("accessSelected")}</span>}
            labelDescription={t("accessSelectedDescription")}
            checked={values.accessScope === "selected"}
            onChange={() => setAccessScope("selected")}
          />
        </Fieldset>
        <ApplicationPicker
          applications={applications}
          selectedApplicationIds={values.selectedApplicationIds}
          disabled={values.accessScope !== "selected"}
          onToggle={toggleApplication}
          // Hidden again as soon as an application is selected or access is set to all
          errorMessage={
            showSelectionError && isSelectionMissing
              ? t("applicationSelectionRequired")
              : undefined
          }
        />

        <h3 className="margin-top-5 margin-bottom-1">{t("externalHeading")}</h3>
        <p className="margin-top-1 maxw-tablet">{t("externalDescription")}</p>
        <p className="maxw-tablet">{t("externalPurpose")}</p>
        <Checkbox
          id="mark-user-external"
          name="isExternal"
          label={t("externalCheckbox")}
          checked={values.isExternal}
          onChange={(event) =>
            updateValues((current) => ({
              ...current,
              isExternal: event.target.checked,
            }))
          }
        />

        <h3 className="margin-top-4 margin-bottom-1">{t("saveHeading")}</h3>
        <p className="margin-top-1 maxw-tablet">{t("saveDescription")}</p>
        {showSaveSuccess && (
          <Alert
            type="success"
            slim
            role="status"
            className="maxw-tablet"
            data-testid="save-permissions-success"
          >
            <AlertText>{t("saveSuccess")}</AlertText>
          </Alert>
        )}
        <Button type="submit" data-testid="save-permission-updates">
          {t("saveButton")}
        </Button>
      </Form>
      <hr className="border-base-lighter margin-top-4" />
      <ConfirmPermissionsModal
        modalRef={confirmModalRef}
        isSubmitting={isSaving}
        onConfirm={() => {
          void confirmSave();
        }}
      />
    </section>
  );
};
