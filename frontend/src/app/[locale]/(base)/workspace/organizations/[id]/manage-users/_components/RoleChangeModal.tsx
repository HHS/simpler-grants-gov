"use client";

import { useTranslations } from "next-intl";
import React, { RefObject } from "react";
import {
  Alert,
  AlertText,
  ButtonGroup,
  ModalFooter,
  ModalRef,
  ModalToggleButton,
} from "@trussworks/react-uswds";

import { PendingActionButton } from "src/components/core/PendingActionButton";
import { SimplerModal } from "src/components/core/SimplerModal";

export interface RoleChangeModalProps {
  isSubmitting: boolean;
  modalRef: RefObject<ModalRef | null>;
  nextRoleName: string;
  onConfirm: () => void;
  onCancel: () => void;
  errorMessage?: string | null;
}

export function RoleChangeModal({
  isSubmitting,
  modalRef,
  nextRoleName,
  onConfirm,
  onCancel,
  errorMessage,
}: RoleChangeModalProps) {
  const t = useTranslations("ManageUsers.confirmationModal");
  const modalTitle = t("header");
  const modalDescription = `${t("description")} ${nextRoleName}?`;

  return (
    <SimplerModal
      modalId="confirmation-role-change-modal"
      modalRef={modalRef}
      titleText={modalTitle}
      className="text-wrap"
      // closing would not cancel a request already in flight
      dismissible={!isSubmitting}
      onClose={onCancel}
    >
      <p className="font-sans-2xs margin-y-4">{modalDescription}</p>

      {errorMessage && (
        <div className="margin-bottom-2">
          <Alert
            slim
            type="error"
            noIcon
            role="alert"
            data-testid="role-change-error"
          >
            <AlertText>{errorMessage}</AlertText>
          </Alert>
        </div>
      )}

      <ModalFooter>
        <ButtonGroup>
          <PendingActionButton
            isPending={isSubmitting}
            pendingText={t("saving")}
            onClick={onConfirm}
          >
            {t("confirm")}
          </PendingActionButton>
          <ModalToggleButton
            modalRef={modalRef}
            closer
            unstyled
            className="padding-105 text-center"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            // least destructive action takes initial focus (provisional
            // decision pending design review)
            data-focus
          >
            {t("cancel")}
          </ModalToggleButton>
        </ButtonGroup>
      </ModalFooter>
    </SimplerModal>
  );
}
