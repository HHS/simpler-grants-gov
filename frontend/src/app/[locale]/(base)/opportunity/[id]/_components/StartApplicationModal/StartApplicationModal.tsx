import { useClientFetch } from "src/hooks/useClientFetch";
import { postUserEvent } from "src/services/event/postUserEvent";
import { ApplicantTypes } from "src/types/competitionsResponseTypes";
import { UserOrganization } from "src/types/userTypes";
import { shouldSubmitOnEnter } from "src/utils/keyboardUtils";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { RefObject, useCallback, useState } from "react";
import {
  Alert,
  AlertText,
  Button,
  ErrorMessage,
  FormGroup,
  ModalFooter,
  ModalRef,
  ModalToggleButton,
} from "@trussworks/react-uswds";

import { SimplerModal } from "src/components/core/SimplerModal";
import { USWDSIcon } from "src/components/core/USWDSIcon";
import { StartApplicationDescription } from "./StartApplicationDescription";
import { StartApplicationInfoBanner } from "./StartApplicationInfoBanner";
import {
  SPECIAL_VALUES,
  StartApplicationNameInput,
  StartApplicationOrganizationInput,
} from "./StartApplicationInputs";

export const StartApplicationModal = ({
  opportunityId,
  opportunityTitle,
  modalRef,
  applicantTypes,
  organizations,
  isLoggedIn,
  loading,
  organizationsError,
  competitionId,
}: {
  opportunityId: string;
  opportunityTitle: string;
  modalRef: RefObject<ModalRef | null>;
  applicantTypes: ApplicantTypes[];
  organizations: UserOrganization[];
  isLoggedIn: boolean;
  loading: boolean;
  organizationsError?: boolean;
  competitionId: string;
}) => {
  const t = useTranslations("OpportunityListing.startApplicationModal");
  const router = useRouter();
  const { clientFetch } = useClientFetch<{ applicationId: string }>(
    "Error starting application",
  );

  const [nameValidationError, setNameValidationError] = useState<string>();
  const [orgValidationError, setOrgValidationError] = useState<string>();
  const [savedApplicationName, setSavedApplicationName] = useState<string>();
  const [selectedOrganization, setSelectedOrganization] = useState<string>();
  const [error, setError] = useState<string>();
  const [updating, setUpdating] = useState<boolean>(false);

  const validateSubmission = useCallback((): boolean => {
    let isValidSubmission = isLoggedIn;

    setNameValidationError("");
    setOrgValidationError("");

    if (!savedApplicationName) {
      setNameValidationError(t("fields.name.validationError"));
      isValidSubmission = false;
    }

    if (applicantTypes.includes("organization") && !selectedOrganization) {
      setOrgValidationError(t("fields.organizationSelect.validationError"));
      isValidSubmission = false;
    }

    return isValidSubmission;
  }, [
    applicantTypes,
    isLoggedIn,
    savedApplicationName,
    selectedOrganization,
    t,
  ]);

  const handleSubmit = useCallback(() => {
    // a request is already in flight
    if (updating) return;
    const isValidSubmission = validateSubmission();
    if (!isValidSubmission) {
      return;
    }
    setUpdating(true);
    // Determine organization_id to send to API
    let organizationToSend: string | undefined;

    if (
      selectedOrganization === SPECIAL_VALUES.INDIVIDUAL ||
      selectedOrganization === SPECIAL_VALUES.NOT_LISTED
    ) {
      organizationToSend = undefined; // Individual applications
    } else {
      organizationToSend = selectedOrganization; // Organization applications
    }

    void clientFetch("/api/applications/start", {
      method: "POST",
      body: JSON.stringify({
        applicationName: savedApplicationName,
        competitionId,
        organization: organizationToSend,
      }),
    })
      .then((data) => {
        const { applicationId } = data;
        return router.push(`/workspace/applications/${applicationId}`);
      })
      .catch((error) => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        if (error.cause === "401") {
          setError(t("loggedOut"));
        } else {
          setError(t("error"));
        }
        console.error(error);
      })
      .finally(() => {
        setUpdating(false);
      });
  }, [
    competitionId,
    router,
    savedApplicationName,
    t,
    selectedOrganization,
    validateSubmission,
    clientFetch,
    updating,
  ]);

  const onClose = useCallback(() => {
    setError("");
    setUpdating(false);
    setNameValidationError("");
    setOrgValidationError("");
    setSavedApplicationName("");
    setSelectedOrganization("");
  }, []);

  const onOpen = useCallback(() => {
    postUserEvent({
      name: "view_start_application_modal",
      properties: { competitionId, opportunityId },
    });
  }, [competitionId, opportunityId]);

  const onNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSavedApplicationName(e.target.value);
  }, []);

  const onOrganizationChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setSelectedOrganization(e.target.value);
    },
    [],
  );

  return (
    <SimplerModal
      modalRef={modalRef}
      className="text-wrap maxw-tablet-lg font-sans-xs"
      modalId={"start-application"}
      onKeyDown={(e) => {
        if (shouldSubmitOnEnter(e)) handleSubmit();
      }}
      onClose={onClose}
      onOpen={onOpen}
    >
      {organizationsError ? (
        <Alert
          type="error"
          noIcon={true}
          slim={true}
          className="margin-bottom-2"
        >
          <AlertText>
            {t.rich("organizationLoadError", {
              telephone: (chunk) => <a href="tel:18005184726">{chunk}</a>,
              email: (chunk) => <a href="mailto:simpler@grants.gov">{chunk}</a>,
              br: () => <br />,
            })}
          </AlertText>
        </Alert>
      ) : null}
      {/* The heading takes initial focus: the description, eligibility banner
          and fields that follow vary by applicant type, so the dialog opens at
          its start (provisional decision pending design review). */}
      <h1
        className="usa-modal__heading"
        id="start-application-heading"
        tabIndex={-1}
        data-focus
      >
        {t("title")}
      </h1>
      <StartApplicationDescription
        organizations={organizations}
        applicantTypes={applicantTypes}
        organizationsError={organizationsError}
      />
      <p className="font-sans-2xs text-base margin-top-1 margin-bottom-0">
        {t("requiredText")}
      </p>
      <p className="font-sans-sm text-bold" data-testid="opportunity-title">
        {t("applyingFor")} {opportunityTitle}
      </p>
      <hr className="margin-y-2 border-base-lighter" />
      <StartApplicationInfoBanner />
      {applicantTypes.includes("organization") ? (
        <FormGroup error={Boolean(orgValidationError)} className="margin-top-1">
          <StartApplicationOrganizationInput
            onOrganizationChange={onOrganizationChange}
            validationError={orgValidationError}
            organizations={organizations}
            selectedOrganization={selectedOrganization}
            applicantTypes={applicantTypes}
          />
        </FormGroup>
      ) : null}
      <FormGroup error={Boolean(nameValidationError)} className="margin-top-1">
        <StartApplicationNameInput
          validationError={nameValidationError}
          onNameChange={onNameChange}
        />
      </FormGroup>
      {error ? <ErrorMessage>{error}</ErrorMessage> : null}
      <ModalFooter>
        <Button
          onClick={handleSubmit}
          type="button"
          data-testid="application-start-save"
          disabled={Boolean(loading || updating || organizationsError)}
        >
          <USWDSIcon
            name="add"
            className="margin-right-05"
            aria-hidden="true"
          />
          {loading || updating ? "Loading..." : t("saveButtonText")}
        </Button>
        <ModalToggleButton
          modalRef={modalRef}
          closer
          unstyled
          className="padding-105 text-center"
          onClick={onClose}
        >
          {t("cancelButtonText")}
        </ModalToggleButton>
      </ModalFooter>
    </SimplerModal>
  );
};
