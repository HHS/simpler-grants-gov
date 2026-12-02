"use client";

import {
  deleteSavedOpportunityForOrganizationAction,
  saveOpportunityForOrganizationAction,
} from "src/app/[locale]/(base)/workspace/saved-opportunities/actions";
import { Organization } from "src/types/applicationResponseTypes";
import { BaseOpportunity } from "src/types/opportunity/opportunityResponseTypes";

import { useTranslations } from "next-intl";
import { RefObject, startTransition, useEffect, useState } from "react";
import {
  Alert,
  AlertText,
  Checkbox,
  Fieldset,
  ModalFooter,
  ModalRef,
  ModalToggleButton,
} from "@trussworks/react-uswds";

import { SimplerModal } from "src/components/core/SimplerModal";

const MODAL_ID = "share-opportunity-to-organizations";

export interface ShareOpportunityToOrganizationsModalProps {
  modalRef: RefObject<ModalRef | null>;
  organizations: Organization[];
  savedToOrganizationIds: Set<string>;
  hasOrganizationsError: boolean;
  selectedOpportunity?: BaseOpportunity | null;
  onSavedOrganizationsChange: (organizationIds: Set<string>) => void;
}

export function ShareOpportunityToOrganizationsModal({
  modalRef,
  organizations,
  savedToOrganizationIds,
  hasOrganizationsError,
  selectedOpportunity,
  onSavedOrganizationsChange,
}: ShareOpportunityToOrganizationsModalProps) {
  const t = useTranslations("ShareOpportunityToOrganization");
  const opportunityId = selectedOpportunity?.opportunity_id;
  const opportunityTitle = selectedOpportunity?.opportunity_title;

  const [pendingOrganizationIds, setPendingOrganizationIds] = useState<
    Set<string>
  >(() => new Set());

  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    // TODO #9633
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPendingOrganizationIds(new Set());
    setActionError(null);
  }, [opportunityId]);

  const updatePendingOrganizationState = (
    organizationId: string,
    isPending: boolean,
  ) => {
    setPendingOrganizationIds((previousPendingOrganizationIds) => {
      const nextPendingOrganizationIds = new Set(
        previousPendingOrganizationIds,
      );

      if (isPending) {
        nextPendingOrganizationIds.add(organizationId);
      } else {
        nextPendingOrganizationIds.delete(organizationId);
      }

      return nextPendingOrganizationIds;
    });
  };

  const handleOrganizationCheckboxChange = (
    organizationId: string,
    isCurrentlyChecked: boolean,
  ) => {
    if (!opportunityId) {
      setActionError(t("modal.error"));
      return;
    }

    setActionError(null);
    updatePendingOrganizationState(organizationId, true);

    startTransition(async () => {
      const actionResult = isCurrentlyChecked
        ? await deleteSavedOpportunityForOrganizationAction({
            organizationId,
            opportunityId,
          })
        : await saveOpportunityForOrganizationAction({
            organizationId,
            opportunityId,
          });

      updatePendingOrganizationState(organizationId, false);

      if (!actionResult?.success) {
        setActionError(actionResult?.error ?? t("modal.error"));
        return;
      }

      const nextSavedOrganizationIds = new Set(savedToOrganizationIds);

      if (isCurrentlyChecked) {
        nextSavedOrganizationIds.delete(organizationId);
      } else {
        nextSavedOrganizationIds.add(organizationId);
      }

      onSavedOrganizationsChange(nextSavedOrganizationIds);
    });
  };

  const modalContent = () => {
    if (hasOrganizationsError) {
      return (
        <Alert type="error" slim noIcon>
          <AlertText>{t("modal.error")}</AlertText>
        </Alert>
      );
    }

    if (organizations.length === 0) {
      return <p>{t("modal.fallbackError")}</p>;
    }

    return (
      <>
        {actionError ? (
          <Alert type="error" slim noIcon>
            <AlertText>{actionError}</AlertText>
          </Alert>
        ) : null}

        <Fieldset
          legend="Which organization should see this?"
          className="display-block saved-opportunity-fieldset"
        >
          <ul className="saved-opportunity-padding-0 margin-0">
            {organizations.map((organization, index) => {
              const organizationId = organization.organization_id;
              const isChecked = savedToOrganizationIds.has(organizationId);
              const isDisabled = pendingOrganizationIds.has(organizationId);

              return (
                <li
                  key={organizationId}
                  className={[
                    "display-block",
                    "border",
                    "border-base-light",
                    "saved-opportunity-padding-1",
                    "saved-opportunity-radius-md",
                    "share-opportunity-checkboxes",
                    isDisabled ? "share-opportunity-item--disabled" : "",
                  ].join(" ")}
                >
                  <Checkbox
                    id={`org-checkbox-${organizationId}`}
                    name={`org-checkbox-${organizationId}`}
                    label={organization.sam_gov_entity.legal_business_name}
                    checked={isChecked}
                    disabled={isDisabled}
                    // the first choice takes initial focus (provisional
                    // decision pending design review)
                    data-focus={index === 0 || undefined}
                    onChange={() =>
                      handleOrganizationCheckboxChange(
                        organizationId,
                        isChecked,
                      )
                    }
                  />
                </li>
              );
            })}
          </ul>
        </Fieldset>
      </>
    );
  };

  return (
    <SimplerModal
      modalRef={modalRef}
      modalId={MODAL_ID}
      className="text-wrap maxw-tablet-lg share-opportunity-modal"
      titleText="Share this opportunity with an organization"
      descriptionId={`${MODAL_ID}-description`}
    >
      <p id={`${MODAL_ID}-description`} className="usa-sr-only">
        {t("modal.description")}
      </p>

      {opportunityTitle ? (
        <>
          <p className="margin-top-1">
            <strong>
              {t("modal.opportunity")} {opportunityTitle}
            </strong>
          </p>
          <hr />
        </>
      ) : null}

      {modalContent()}

      <ModalFooter>
        <ModalToggleButton
          modalRef={modalRef}
          closer
          unstyled
          className="saved-opportunity-padding-105 text-center"
        >
          {t("modal.close")}
        </ModalToggleButton>
      </ModalFooter>
    </SimplerModal>
  );
}
