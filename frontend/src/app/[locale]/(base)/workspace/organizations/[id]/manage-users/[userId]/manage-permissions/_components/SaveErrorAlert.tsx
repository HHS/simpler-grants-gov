"use client";

import { useTranslations } from "next-intl";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Alert, AlertHeading, AlertText } from "@trussworks/react-uswds";

type SaveErrorState = {
  showSaveError: boolean;
  setShowSaveError: (show: boolean) => void;
};

const SaveErrorContext = createContext<SaveErrorState | null>(null);

// The save happens in the form, but its error is shown at the top of the page,
// so both are wrapped in this provider to share the error state.
export const SaveErrorProvider = ({ children }: { children: ReactNode }) => {
  const [showSaveError, setShowSaveError] = useState(false);

  return (
    <SaveErrorContext.Provider value={{ showSaveError, setShowSaveError }}>
      {children}
    </SaveErrorContext.Provider>
  );
};

export const useSaveError = (): SaveErrorState => {
  const saveError = useContext(SaveErrorContext);
  if (!saveError) {
    throw new Error("useSaveError must be used within SaveErrorProvider");
  }
  return saveError;
};

export const SaveErrorAlert = () => {
  const t = useTranslations("ManagePermissions.saveError");
  const { showSaveError } = useSaveError();
  const alertRef = useRef<HTMLDivElement>(null);

  // The form is further down the page, so move focus to the error once it shows
  useEffect(() => {
    if (!showSaveError) return;
    alertRef.current?.scrollIntoView?.({ block: "start" });
    alertRef.current?.focus();
  }, [showSaveError]);

  if (!showSaveError) return null;

  return (
    <div ref={alertRef} tabIndex={-1} className="margin-bottom-4">
      <Alert type="error" role="alert" data-testid="save-permissions-error">
        <AlertHeading level="h2">{t("heading")}</AlertHeading>
        <AlertText>{t("message")}</AlertText>
      </Alert>
    </div>
  );
};
