import { MissingAuthError, UnauthorizedError } from "src/errors";
import { getSession } from "src/services/auth/session";
import { getUserOrganizations } from "src/services/fetch/fetchers/organizationsFetcher";
import { getUserPrivileges } from "src/services/fetch/fetchers/userFetcher";
import { Organization } from "src/types/applicationResponseTypes";
import { LocalizedPageProps } from "src/types/intl";
import { UserPrivilegesResponse } from "src/types/userTypes";

import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { PropsWithChildren } from "react";
import { Alert, AlertText, GridContainer } from "@trussworks/react-uswds";

import { AuthenticationGate } from "src/components/core/AuthenticationGate";
import Breadcrumbs from "src/components/core/Breadcrumbs";
import { UnauthenticatedMessage } from "src/components/core/UnauthenticatedMessage";
import { UserOrganizationsList } from "src/components/organizations/UserOrganizationsList";

const OrganizationsPageWrapper = ({ children }: PropsWithChildren) => {
  const t = useTranslations("Organizations");
  return (
    <GridContainer>
      <Breadcrumbs
        breadcrumbList={[
          {
            title: t("breadcrumbWorkspace"),
            path: `/workspace`,
          },
          {
            title: t("breadcrumbOrganizations"),
          },
        ]}
      />
      <h1 className="margin-top-0 margin-bottom-5">{t("pageTitle")}</h1>
      {children}
    </GridContainer>
  );
};

const OrganizationsErrorPage = () => {
  const t = useTranslations("Organizations");

  return (
    <OrganizationsPageWrapper>
      <div className="margin-bottom-15">
        <Alert slim={true} noIcon={true} type="error">
          <AlertText>{t("errorMessage")}</AlertText>
        </Alert>
      </div>
    </OrganizationsPageWrapper>
  );
};

async function OrganizationsPage({ params }: LocalizedPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  let userOrganizations: Organization[];
  let userRoles: UserPrivilegesResponse;
  try {
    const session = await getSession();
    if (!session || !session.token) {
      throw new MissingAuthError(
        "No active session for viewing Organizations.",
      );
    }
    const userRolesPromise = getUserPrivileges(session.user_id);
    const userOrganizationsPromise = getUserOrganizations(session.user_id);

    [userRoles, userOrganizations] = await Promise.all([
      userRolesPromise,
      userOrganizationsPromise,
    ]);
  } catch (error) {
    if (
      error instanceof MissingAuthError ||
      error instanceof UnauthorizedError
    ) {
      return <UnauthenticatedMessage />;
    }
    return <OrganizationsErrorPage />;
  }

  return (
    <AuthenticationGate>
      <OrganizationsPageWrapper>
        <UserOrganizationsList
          userOrganizations={userOrganizations}
          userRoles={userRoles}
        />
      </OrganizationsPageWrapper>
    </AuthenticationGate>
  );
}

export default OrganizationsPage;
