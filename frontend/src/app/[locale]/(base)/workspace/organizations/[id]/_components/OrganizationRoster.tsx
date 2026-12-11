import { MissingAuthError } from "src/errors";
import { getOrganizationUsers } from "src/services/fetch/fetchers/organizationsFetcher";
import { logger } from "src/services/logger/simplerLogger";
import { UserDetail } from "src/types/userTypes";

import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Alert, AlertText, Table } from "@trussworks/react-uswds";

import GeneralErrorAlert from "src/components/core/GeneralErrorAlert";
import { OrganizationRosterInfo } from "./OrganizationRosterInfo";

export const OrganizationRosterSkeleton = ({
  organizationId,
  showExternal = false,
}: {
  organizationId: string;
  showExternal?: boolean;
}) => {
  const t = useTranslations("OrganizationDetail.rosterTable");
  return (
    <>
      <OrganizationRosterInfo organizationId={organizationId} />
      <Table className="width-full overflow-wrap simpler-application-forms-table">
        <thead>
          <tr>
            <th scope="col" className="bg-base-lightest padding-y-205">
              {t("headings.email")}
            </th>
            <th scope="col" className="bg-base-lightest padding-y-205">
              {t("headings.name")}
            </th>
            <th scope="col" className="bg-base-lightest padding-y-205">
              {t("headings.roles")}
            </th>
            {showExternal && (
              <th scope="col" className="bg-base-lightest padding-y-205">
                {t("headings.external")}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          <OrganizationUserRow
            email="Loading"
            user_id="0"
            first_name="Loading"
            last_name="Loading"
            key="suspended"
            showExternal={showExternal}
          />
        </tbody>
      </Table>
    </>
  );
};

type OrganizationUserRowProps = UserDetail & {
  showExternal?: boolean;
  externalLabel?: string;
};

const OrganizationUserRow = ({
  email,
  first_name,
  last_name,
  roles,
  is_external,
  showExternal = false,
  externalLabel,
}: OrganizationUserRowProps) => {
  const fullName = first_name && last_name ? `${first_name} ${last_name}` : "";
  const roleNames = roles?.reduce(
    (joined, { role_name }, index) =>
      joined + `${index > 0 ? ", " : ""}${role_name}`,
    "",
  );
  return (
    <tr>
      <td>{email}</td>
      <td>{fullName}</td>
      <td>{roleNames}</td>
      {showExternal && <td>{is_external && externalLabel}</td>}
    </tr>
  );
};

export const OrganizationRoster = async ({
  organizationId,
  showExternal = false,
}: {
  organizationId: string;
  showExternal?: boolean;
}) => {
  const t = await getTranslations("OrganizationDetail.rosterTable");

  let organizationUsers;
  try {
    organizationUsers = await getOrganizationUsers(organizationId);
  } catch (e) {
    if (e instanceof MissingAuthError) {
      return (
        <Alert type="error">
          <AlertText>not logged in</AlertText>
        </Alert>
      );
    }
    logger.error(
      { err: e, organizationId },
      "Unable to fetch organization users",
    );
    return <GeneralErrorAlert />;
  }

  if (organizationUsers?.length) {
    return (
      <>
        <OrganizationRosterInfo organizationId={organizationId} />
        <Table className="width-full overflow-wrap simpler-application-forms-table">
          <thead>
            <tr>
              <th scope="col" className="bg-base-lightest padding-y-205">
                {t("headings.email")}
              </th>
              <th scope="col" className="bg-base-lightest padding-y-205">
                {t("headings.name")}
              </th>
              <th scope="col" className="bg-base-lightest padding-y-205">
                {t("headings.roles")}
              </th>
              {showExternal && (
                <th scope="col" className="bg-base-lightest padding-y-205">
                  {t("headings.external")}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {organizationUsers.map((props: UserDetail) => (
              <OrganizationUserRow
                {...props}
                key={props.email}
                showExternal={showExternal}
                externalLabel={t("externalLabel")}
              />
            ))}
          </tbody>
        </Table>
      </>
    );
  }
};
