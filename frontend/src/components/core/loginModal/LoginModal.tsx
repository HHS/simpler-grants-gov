"use-client";

import { RefObject } from "react";
import {
  ModalFooter,
  ModalRef,
  ModalToggleButton,
} from "@trussworks/react-uswds";

import { LoginLink } from "src/components/core/LoginButton";
import { SimplerModal } from "src/components/core/SimplerModal";
import { USWDSIcon } from "src/components/core/USWDSIcon";

export const LoginModal = ({
  modalRef,
  helpText,
  titleText,
  descriptionText,
  buttonText,
  closeText,
  modalId,
}: {
  modalRef: RefObject<ModalRef>;
  helpText: string;
  titleText: string;
  descriptionText: string;
  buttonText: string;
  closeText: string;
  modalId: string;
}) => {
  // Derived once so the aria-describedby and the element it names cannot drift.
  const descriptionId = `${modalId}-description`;

  return (
    <SimplerModal
      modalId={modalId}
      modalRef={modalRef}
      titleText={titleText}
      descriptionId={descriptionId}
      className="text-wrap"
    >
      <LoginModalBody
        buttonText={buttonText}
        closeText={closeText}
        descriptionText={descriptionText}
        descriptionId={descriptionId}
        helpText={helpText}
        modalRef={modalRef}
      />
    </SimplerModal>
  );
};

export const LoginModalBody = ({
  buttonText,
  closeText,
  descriptionText,
  descriptionId,
  helpText,
  modalRef,
}: {
  buttonText: string;
  closeText: string;
  descriptionText: string;
  descriptionId?: string;
  helpText: string;
  modalRef: RefObject<ModalRef | null>;
}) => {
  return (
    <>
      <p>{helpText}</p>
      <p id={descriptionId} className="font-sans-2xs margin-y-4">
        {descriptionText}
      </p>
      <ModalFooter>
        <div className="usa-button-group">
          <div className="usa-button-group__item">
            {/* sign in is the purpose of this dialog, so it takes initial
                focus (provisional decision pending design review) */}
            <LoginLink className="usa-button" data-focus>
              {buttonText}
              <USWDSIcon
                className="usa-icon margin-right-05 margin-left-neg-05"
                name="launch"
                key="login-gov-link-icon"
              />
            </LoginLink>
          </div>
          <div className="usa-button-group__item">
            <ModalToggleButton
              modalRef={modalRef}
              closer
              unstyled
              className="padding-105 text-center"
            >
              {closeText}
            </ModalToggleButton>
          </div>
        </div>
      </ModalFooter>
    </>
  );
};
