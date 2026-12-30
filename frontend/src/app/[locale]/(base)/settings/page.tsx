import { Metadata } from "next";
import { UserProfileForm } from "src/app/[locale]/(base)/settings/_components/UserProfileForm";
import { MissingAuthError, UnauthorizedError } from "src/errors";
import { getSession } from "src/services/auth/session";
import { getUserDetails } from "src/services/fetch/fetchers/userFetcher";
import { logger } from "src/services/logger/simplerLogger";
import { LocalizedPageProps } from "src/types/intl";

import { getTranslations } from "next-intl/server";
import { ErrorMessage, GridContainer } from "@trussworks/react-uswds";

import { UnauthenticatedMessage } from "src/components/core/UnauthenticatedMessage";

export async function generateMetadata({
  params,
}: LocalizedPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  const meta: Metadata = {
    title: t("Settings.pageTitle"),
    description: t("Index.metaDescription"),
  };
  return meta;
}

async function Settings() {
  const t = await getTranslations("Settings");

  const session = await getSession();
  if (!session?.email) {
    // this won't happen, as email is required on sessions, and we're wrapping this in an auth gate in the layout
    logger.warn("No user session, or user has no email address");
    return;
  }
  let userDetails;
  try {
    userDetails = await getUserDetails(session.user_id);
  } catch (error) {
    if (
      error instanceof MissingAuthError ||
      error instanceof UnauthorizedError
    ) {
      return <UnauthenticatedMessage />;
    }
    logger.error({ err: error }, "Unable to fetch user details");
  }

  return (
    <GridContainer className="padding-top-2 tablet:padding-y-6">
      <h1 className="margin-bottom-6">{t("title")}</h1>
      {userDetails ? (
        <UserProfileForm userDetails={userDetails} />
      ) : (
        <ErrorMessage>{t("fetchError")}</ErrorMessage>
      )}
    </GridContainer>
  );
}

export default Settings;
