import { useTranslations } from "next-intl";
import {
  Alert,
  AlertHeading,
  AlertText,
  GridContainer,
} from "@trussworks/react-uswds";

export const UnauthorizedMessage = () => {
  const t = useTranslations("Errors");
  return (
    <GridContainer className="margin-top-4">
      <Alert type="error">
        <AlertHeading level="h4">{t("unauthorized")}</AlertHeading>
        <AlertText>{t("unauthorizedExplanation")}</AlertText>
      </Alert>
    </GridContainer>
  );
};
