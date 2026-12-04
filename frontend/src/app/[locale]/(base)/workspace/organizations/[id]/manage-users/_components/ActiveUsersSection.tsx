import { RemoveUserButton } from "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/_components/RemoveUserButton";
import { RoleManager } from "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/_components/RoleManager";
import {
  ORG_COLLABORATOR_ROLE_ID,
  ORGANIZATION_BASE_ROLE_IDS,
} from "src/constants/roles";
import type { FetchedResource } from "src/types/authTypes";
import type { UserDetail, UserRole } from "src/types/userTypes";
import { formatFullName } from "src/utils/userNameUtils";

import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { ErrorMessage, GridContainer } from "@trussworks/react-uswds";

import {
  TableCellData,
  TableWithResponsiveHeader,
} from "src/components/core/TableWithResponsiveHeader";
import { USWDSIcon } from "src/components/core/USWDSIcon";

interface ActiveUsersSectionProps {
  organizationId: string;
  activeUsers: FetchedResource;
  roles: FetchedResource;
  // Feature flag is on and the current user can manage organization members
  showManagePermissions?: boolean;
  // Feature flag is on
  showExternal?: boolean;
}

export async function ActiveUsersSection({
  organizationId,
  activeUsers,
  roles,
  showManagePermissions = false,
  showExternal = false,
}: ActiveUsersSectionProps) {
  const t = await getTranslations("ManageUsers");

  const usersData = activeUsers.data as UserDetail[] | undefined;
  const usersError = activeUsers.error;

  const rolesData = roles.data as UserRole[] | undefined;
  const rolesError = roles.error;

  if (usersError || !usersData) {
    return (
      <GridContainer className="padding-top-2 tablet:padding-y-6">
        <ErrorMessage>{t("activeUsersFetchError")}</ErrorMessage>
      </GridContainer>
    );
  }

  const availableRoles: UserRole[] = rolesData ?? [];
  const roleOptions =
    availableRoles.length > 0
      ? availableRoles.map((role) => ({
          value: role.role_id,
          label: role.role_name,
        }))
      : [];

  const rolesFetchFailed = Boolean(rolesError);

  const tableHeaders: TableCellData[] = [
    { cellData: t("usersTable.emailHeading") },
    { cellData: t("usersTable.nameHeading") },
    { cellData: t("usersTable.roleHeading") },
    ...(showExternal ? [{ cellData: t("usersTable.externalHeading") }] : []),
    ...(showManagePermissions
      ? [{ cellData: t("usersTable.managePermissionsHeading") }]
      : []),
    { cellData: t("usersTable.actionsHeading") },
  ];

  const transformTableRowData = (userDetails: UserDetail[]) =>
    userDetails.map((user) => {
      // Check if user is an ebiz poc (property may exist at runtime even if not in type)
      const isEbizPoc =
        (user as UserDetail & { is_ebiz_poc?: boolean }).is_ebiz_poc === true;

      // Collaborators also hold granular application roles, so the first role
      // isn't always the base role. Pick the Admin, Member or Collaborator role.
      // If the user has no base role, fall back to the first available org role,
      // otherwise leave it empty so we render read-only text.
      const baseRoleId = user.roles?.find((role) =>
        ORGANIZATION_BASE_ROLE_IDS.includes(role.role_id),
      )?.role_id;
      const currentRoleId = baseRoleId ?? availableRoles[0]?.role_id ?? "";

      // We only allow editing when:
      // - the roles fetch succeeded
      // - we have at least one role option from the org
      // - we have a non-empty currentRoleId to bind the picker to
      // - the user is not an ebiz poc
      const canEditRoles =
        !rolesFetchFailed &&
        roleOptions.length > 0 &&
        !!currentRoleId &&
        !isEbizPoc;

      // Prefer formatted full name; fall back to empty string if no name data is present.
      const name = formatFullName(user) || "";

      const rowClassName = isEbizPoc ? "text-base-dark" : undefined;

      // Only Collaborator rows link to manage-permissions. Admin rows get no link.
      const isCollaborator = baseRoleId === ORG_COLLABORATOR_ROLE_ID;

      // On mobile the long column label sits right next to the link, so the
      // link gets a small left margin there.
      const managePermissionsCell = {
        cellData: isCollaborator ? (
          <Link
            href={`/workspace/organizations/${organizationId}/manage-users/${user.user_id}/manage-permissions`}
            className="display-inline-flex flex-align-center margin-left-1 tablet-lg:margin-left-0"
            data-testid={`manage-permissions-link-${user.user_id}`}
          >
            <USWDSIcon name="edit" className="usa-icon margin-right-05" />
            {t("usersTable.editPermissions")}{" "}
            {/* every row has the same visible label, so name the user for screen readers */}
            <span className="usa-sr-only">
              {t("usersTable.editPermissionsFor", {
                name: name || user.email,
              })}
            </span>
          </Link>
        ) : (
          ""
        ),
        className: rowClassName,
      };

      return [
        { cellData: user.email, className: rowClassName },
        { cellData: name, className: rowClassName },
        {
          cellData: (
            <RoleManager
              organizationId={organizationId}
              userId={user.user_id}
              currentRoleId={currentRoleId}
              roleOptions={roleOptions}
              disabled={!canEditRoles}
            />
          ),
          className: rowClassName,
        },
        ...(showExternal
          ? [
              {
                cellData: user.is_external ? t("usersTable.externalLabel") : "",
                className: rowClassName,
              },
            ]
          : []),
        ...(showManagePermissions ? [managePermissionsCell] : []),
        {
          cellData: (
            <RemoveUserButton
              organizationId={organizationId}
              userId={user.user_id}
              userName={name || user.email}
              disabled={isEbizPoc}
            />
          ),
          className: rowClassName,
        },
      ];
    });

  return (
    <section className="usa-table-container--scrollable margin-bottom-5 margin-top-0">
      <h2 className="margin-bottom-1 font-sans-lg">
        {t("activeUsersHeading")}
      </h2>
      <p className="margin-bottom-2 margin-top-1 maxw-full">
        {t("activeUsersTableDescription")}
      </p>

      {rolesFetchFailed && (
        <ErrorMessage className="margin-bottom-2">
          {t("roleManager.errorState")}
        </ErrorMessage>
      )}

      {usersData.length === 0 ? (
        <p className="maxw-full" data-testid="active-users-empty">
          {t("activeUsersTableZeroState")}
        </p>
      ) : (
        <TableWithResponsiveHeader
          headerContent={tableHeaders}
          tableRowData={transformTableRowData(usersData)}
        />
      )}
    </section>
  );
}
