"use client";

import { useTranslations } from "next-intl";
import { RefObject } from "react";
import {
  Alert,
  Button,
  ButtonGroup,
  ModalFooter,
  ModalRef,
  ModalToggleButton,
} from "@trussworks/react-uswds";

import { LoadingButton } from "src/components/core/LoadingButton";
import { SimplerModal } from "src/components/core/SimplerModal";

const MODAL_ID = "confirm-permission-updates-modal";

export function ConfirmPermissionsModal({
  modalRef,
  onConfirm,
  onCancel,
  isSubmitting = false,
  showError = false,
}: {
  modalRef: RefObject<ModalRef | null>;
  onConfirm: () => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  showError?: boolean;
}) {
  const t = useTranslations("ManagePermissions.confirmModal");

  return (
    <SimplerModal
      modalId={MODAL_ID}
      modalRef={modalRef}
      titleText={t("heading")}
      descriptionId={`${MODAL_ID}-description`}
      className="text-wrap"
      onClose={onCancel}
    >
      <p id={`${MODAL_ID}-description`} className="font-sans-2xs margin-y-4">
        {t("description")}
      </p>
      {showError && (
        <div className="margin-bottom-2">
          <Alert
            slim
            type="error"
            noIcon
            headingLevel="h6"
            role="alert"
            data-testid="save-permissions-error"
          >
            {t("errorState")}
          </Alert>
        </div>
      )}
      <ModalFooter>
        <ButtonGroup>
          {isSubmitting ? (
            <LoadingButton
              id="confirm-permission-updates-saving"
              message={t("saving")}
            />
          ) : (
            <Button
              type="button"
              onClick={onConfirm}
              data-testid="confirm-permission-updates"
            >
              {t("confirm")}
            </Button>
          )}
          <ModalToggleButton
            modalRef={modalRef}
            closer
            unstyled
            className="padding-105 text-center"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {t("cancel")}
          </ModalToggleButton>
        </ButtonGroup>
      </ModalFooter>
    </SimplerModal>
  );
}
