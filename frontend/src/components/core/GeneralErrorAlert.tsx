"use client";

import { useTranslations } from "next-intl";
import { Alert, AlertHeading, AlertText } from "@trussworks/react-uswds";

const GeneralErrorAlert = ({ callToAction }: { callToAction?: string }) => {
  const t = useTranslations("Errors");

  return (
    <Alert type="error">
      <AlertHeading level="h4">{t("heading")}</AlertHeading>
      <AlertText>
        {t("genericMessage")} {callToAction}
      </AlertText>
    </Alert>
  );
};

export default GeneralErrorAlert;
