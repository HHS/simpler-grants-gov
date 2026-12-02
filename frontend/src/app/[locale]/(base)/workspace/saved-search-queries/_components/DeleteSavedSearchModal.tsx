"use client";

import { useClientFetch } from "src/hooks/useClientFetch";
import { useUser } from "src/services/auth/useUser";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { RefObject, useCallback, useMemo, useRef, useState } from "react";
import {
  ModalFooter,
  ModalHeading,
  ModalRef,
  ModalToggleButton,
} from "@trussworks/react-uswds";

import { PendingActionButton } from "src/components/core/PendingActionButton";
import SimplerAlert from "src/components/core/SimplerAlert";
import { SimplerModal } from "src/components/core/SimplerModal";
import { USWDSIcon } from "src/components/core/USWDSIcon";

function SuccessContent({
  modalRef,
  modalId,
  onClose,
}: {
  modalRef: RefObject<ModalRef | null>;
  modalId: string;
  onClose: () => void;
}) {
  const t = useTranslations("SavedSearches.editModal");
  return (
    <>
      <ModalHeading id={`${modalId}-heading`}>{t("successTitle")}</ModalHeading>
      <ModalFooter>
        <ModalToggleButton
          modalRef={modalRef}
          closer
          unstyled
          onClick={onClose}
        >
          {t("closeText")}
        </ModalToggleButton>
      </ModalFooter>
    </>
  );
}

export function DeleteSavedSearchModal({
  savedSearchId,
  deleteText,
  queryName,
}: {
  savedSearchId: string;
  deleteText: string;
  queryName: string;
}) {
  const modalId = useMemo(
    () => `delete-save-search-${savedSearchId}`,
    [savedSearchId],
  );

  const t = useTranslations("SavedSearches.deleteModal");
  const modalRef = useRef<ModalRef>(null);
  const { user } = useUser();
  const { clientFetch } = useClientFetch<Response>(
    "Error deleting saved search",
    { jsonResponse: false, authGatedRequest: true },
  );
  const router = useRouter();

  const [apiError, setApiError] = useState<boolean>();
  const [loading, setLoading] = useState<boolean>();
  const [updated, setUpdated] = useState<boolean>();

  const handleSubmit = useCallback(() => {
    // no request is sent when signed out, so don't enter the pending state:
    // it blocks closing the dialog and would never be cleared
    if (!user?.isLoggedIn) {
      return;
    }
    setLoading(true);
    clientFetch("/api/user/saved-searches", {
      method: "DELETE",
      body: JSON.stringify({ searchId: savedSearchId }),
    })
      .then(() => {
        setUpdated(true);
        router.refresh();
      })
      .catch((error) => {
        setApiError(true);
        console.error(error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user?.isLoggedIn, savedSearchId, router, clientFetch]);

  const onClose = useCallback(() => {
    setUpdated(false);
    setApiError(false);
    setLoading(false);
  }, []);

  return (
    <>
      <ModalToggleButton
        modalRef={modalRef}
        opener
        data-testid={`open-delete-saved-search-modal-button-${savedSearchId}`}
        type="button"
        className="padding-1 hover:bg-base-lightest"
        unstyled
      >
        <USWDSIcon name="delete" key="delete-saved-search" />
        {deleteText}
      </ModalToggleButton>
      <SimplerModal
        modalRef={modalRef}
        className="text-wrap"
        modalId={modalId}
        titleText={updated ? undefined : t("title")}
        // The success state is a heading and a close button with nothing to
        // describe, so it intentionally goes without a description.
        descriptionId={updated ? undefined : `${modalId}-description`}
        // closing would not cancel a request already in flight
        dismissible={!loading}
        onClose={onClose}
      >
        {updated ? (
          <SuccessContent
            modalRef={modalRef}
            modalId={modalId}
            onClose={onClose}
          />
        ) : (
          <>
            <p
              id={`${modalId}-description`}
              className="font-sans-2xs margin-y-4"
            >
              {t("description")} &quot;{queryName}&quot;?
            </p>
            {apiError && (
              <SimplerAlert
                alertClick={() => setApiError(false)}
                buttonId={`deleteSavedSearchApiError-${savedSearchId}`}
                messageText={t("apiError")}
                type="error"
              />
            )}

            <ModalFooter>
              <PendingActionButton
                isPending={!!loading}
                pendingText={t("loading")}
                onClick={handleSubmit}
                testId={`delete-saved-search-button-${savedSearchId}`}
              >
                {t("deleteText")}
              </PendingActionButton>
              <ModalToggleButton
                modalRef={modalRef}
                closer
                unstyled
                onClick={onClose}
                disabled={!!loading}
                // least destructive action first (provisional decision pending
                // design review)
                data-focus
              >
                {t("cancelText")}
              </ModalToggleButton>
            </ModalFooter>
          </>
        )}
      </SimplerModal>
    </>
  );
}
