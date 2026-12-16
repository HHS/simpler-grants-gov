"use client";

import { ParsedError } from "src/types/generalTypes";
import { ErrorProps } from "src/types/uiTypes";

import { useTranslations } from "next-intl";
import { Alert, AlertHeading, AlertText } from "@trussworks/react-uswds";

import GeneralErrorAlert from "src/components/core/GeneralErrorAlert";

function isValidJSON(str: string) {
  try {
    JSON.parse(str);
    return true;
  } catch (_e) {
    return false; // String is not valid JSON
  }
}

export function SearchError({ error }: ErrorProps) {
  const t = useTranslations("Search");

  const parsedErrorData = isValidJSON(error.message)
    ? (JSON.parse(error.message) as ParsedError)
    : {};

  // note that the validation error will contain untranslated strings
  // and will only appear in development, prod builds will not include user facing error details
  const ErrorAlert =
    parsedErrorData.details && parsedErrorData.type === "ValidationError" ? (
      <Alert type="error">
        <AlertHeading level="h4">{t("validationError")}</AlertHeading>
        <AlertText>{`Error in ${parsedErrorData.details.field || "a search field"}: ${parsedErrorData.details.message || "adjust your search and try again"}`}</AlertText>
      </Alert>
    ) : (
      <GeneralErrorAlert callToAction={t("genericErrorCta")} />
    );

  return <div className="tablet:grid-col-8">{ErrorAlert}</div>;
}
