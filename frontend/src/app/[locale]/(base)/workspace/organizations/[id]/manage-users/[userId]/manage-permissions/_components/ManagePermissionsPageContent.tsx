import TopLevelError from "src/app/[locale]/(base)/error/page";
import { getOrganizationDetails } from "src/services/fetch/fetchers/organizationsFetcher";
import { logger } from "src/services/logger/simplerLogger";
import { AuthorizedData, FetchedResource } from "src/types/authTypes";
import {
  OrganizationApplicationListItem,
  OrganizationUserRoles,
} from "src/types/organizationTypes";
import { hasConfirmedPrivilege } from "src/utils/hasConfirmedPrivilege";

import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { GridContainer } from "@trussworks/react-uswds";

import Breadcrumbs from "src/components/core/Breadcrumbs";
import { UnauthorizedMessage } from "src/components/core/UnauthorizedMessage";
import { CurrentPermissions } from "./CurrentPermissions";
import { PermissionsPageNav } from "./PermissionsPageNav";
import { SaveErrorAlert, SaveErrorProvider } from "./SaveErrorAlert";
import { UpdatePermissionsForm } from "./UpdatePermissionsForm";
import { toManagedUserPermissions } from "./userPermissions";

// Returns the resource's data, calls notFound() on a 404, or returns
// undefined after logging any other failure so the caller can show an error.
const getResourceData = <T,>(
  resource: FetchedResource | undefined,
  resourceLabel: string,
  logContext: Record<string, string>,
): T | undefined => {
  if (resource?.statusCode === 404) {
    logger.error(
      {
        ...logContext,
        resource: resourceLabel,
        statusCode: resource.statusCode,
        error: resource.error,
      },
      "Not found while retrieving manage permissions resource",
    );
    notFound();
  }

  if (!resource?.data || resource.error || resource.statusCode !== 200) {
    logger.error(
      {
        ...logContext,
        resource: resourceLabel,
        statusCode: resource?.statusCode,
        error: resource?.error,
      },
      "Error retrieving manage permissions resource",
    );
    return undefined;
  }

  return resource.data as T;
};

export async function ManagePermissionsPageContent({
  organizationId,
  userId,
  authorizedData,
}: {
  organizationId: string;
  userId: string;
  authorizedData?: AuthorizedData;
}) {
  if (!authorizedData) {
    throw new Error(
      "ManagePermissionsPageContent must be wrapped in AuthorizationGate",
    );
  }

  // The gate only blocks on a 403 from a fetched resource, so the privilege
  // check result has to be enforced here.
  const canManageMembers = hasConfirmedPrivilege(
    authorizedData.confirmedPrivileges,
    organizationId,
    "manage_org_members",
  );
  if (!canManageMembers) {
    return <UnauthorizedMessage />;
  }

  // 403s are already handled by AuthorizationGate's onUnauthorized, so only
  // other failure statuses need to be checked here. Both resources must load
  // so the form is never shown with partial data.
  const { organizationApplicationsList, organizationUserRoles } =
    authorizedData.fetchedResources as {
      organizationApplicationsList?: FetchedResource;
      organizationUserRoles?: FetchedResource;
    };

  const applicationsData = getResourceData<OrganizationApplicationListItem[]>(
    organizationApplicationsList,
    "organization applications list",
    { organizationId },
  );
  const userRolesData = getResourceData<OrganizationUserRoles>(
    organizationUserRoles,
    "organization user roles",
    { organizationId, userId },
  );

  if (!applicationsData || !userRolesData) {
    return <TopLevelError />;
  }

  const applications = applicationsData.map(
    ({ application_id, application_name }) => ({
      applicationId: application_id,
      applicationName: application_name,
    }),
  );

  const t = await getTranslations("ManagePermissions");
  const tManageUsers = await getTranslations("ManageUsers");
  const user = toManagedUserPermissions(userRolesData, {
    organizationId,
    userId,
  });

  // The breadcrumb falls back to a generic label if the organization can't be
  // loaded, so the page still renders
  let organizationName: string | undefined;
  try {
    const organization = await getOrganizationDetails(organizationId);
    organizationName = organization?.sam_gov_entity?.legal_business_name;
  } catch (e) {
    logger.error(
      { err: e, organizationId },
      "Unable to fetch organization information",
    );
  }

  return (
    <GridContainer className="padding-bottom-6">
      <SaveErrorProvider>
        <Breadcrumbs
          breadcrumbList={[
            { title: tManageUsers("breadcrumbWorkspace"), path: "/workspace" },
            {
              title: tManageUsers("breadcrumbOrganizations"),
              path: "/workspace/organizations",
            },
            {
              title: organizationName ?? t("breadcrumbOrganization"),
              path: `/workspace/organizations/${organizationId}`,
            },
            {
              title: tManageUsers("pageHeading"),
              path: `/workspace/organizations/${organizationId}/manage-users`,
            },
            { title: t("pageHeading") },
          ]}
        />
        <SaveErrorAlert />
        {/* The External label is its own field and is never added to the name */}
        <h1 className="margin-top-0 margin-bottom-6 font-sans-xl">
          <span className="display-block margin-bottom-2 font-sans-md">
            {t("pageHeading")}
          </span>
          {t("userSummary", { name: user.name, roleName: user.roleName })}
        </h1>
        <div className="usa-in-page-nav-container">
          <div className="order-2 width-full">
            <CurrentPermissions roleName={user.roleName} />
            <hr className="border-base-lighter margin-y-5" />
            <UpdatePermissionsForm
              organizationId={organizationId}
              userId={userId}
              baseRoleId={user.baseRoleId}
              initialValues={{
                accessScope: user.accessScope,
                selectedApplicationIds: user.selectedApplicationIds,
                isExternal: user.isExternal,
              }}
              applications={applications}
            />
          </div>
          <PermissionsPageNav
            title={t("onThisPage")}
            fields={[
              {
                href: "current-permissions",
                text: t("currentPermissions.heading"),
              },
              {
                href: "update-permissions",
                text: t("updatePermissions.heading"),
              },
            ]}
          />
        </div>
      </SaveErrorProvider>
    </GridContainer>
  );
}
