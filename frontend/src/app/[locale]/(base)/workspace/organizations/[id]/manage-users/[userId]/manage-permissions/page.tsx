import { Metadata } from "next";
import { ManagePermissionsPageContent } from "src/app/[locale]/(base)/workspace/organizations/[id]/manage-users/[userId]/manage-permissions/_components/ManagePermissionsPageContent";
import withFeatureFlag from "src/services/featureFlags/withFeatureFlag";
import {
  getOrganizationApplications,
  getOrganizationUserRoles,
} from "src/services/fetch/fetchers/organizationsFetcher";
import { WithFeatureFlagProps } from "src/types/uiTypes";

import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { AuthorizationGate } from "src/components/core/AuthorizationGate";
import { UnauthorizedMessage } from "src/components/core/UnauthorizedMessage";

type ManagePermissionsPageProps = {
  params: Promise<{ locale: string; id: string; userId: string }>;
} & WithFeatureFlagProps;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });

  return {
    title: t("ManagePermissions.pageTitle"),
    description: t("Index.metaDescription"),
  };
}

async function ManagePermissionsPage({ params }: ManagePermissionsPageProps) {
  const { id: organizationId, userId } = await params;

  // The gate renders onUnauthorized if either fetch returns a 403; other
  // fetch errors and the privilege check result are handled by
  // ManagePermissionsPageContent itself.
  return (
    <AuthorizationGate
      resourcePromises={{
        organizationApplicationsList:
          getOrganizationApplications(organizationId),
        organizationUserRoles: getOrganizationUserRoles(organizationId, userId),
      }}
      requiredPrivileges={[
        {
          resourceId: organizationId,
          resourceType: "organization",
          privilege: "manage_org_members",
        },
      ]}
      onUnauthorized={() => <UnauthorizedMessage />}
    >
      <ManagePermissionsPageContent
        organizationId={organizationId}
        userId={userId}
      />
    </AuthorizationGate>
  );
}

// withFeatureFlag renders the wrapped component while the flag is off and
// calls onEnabled once it's on, so the page is only shown when the flag is on.
const FeatureDisabled = () => notFound();

export default withFeatureFlag<ManagePermissionsPageProps, React.JSX.Element>(
  FeatureDisabled,
  "enableExternalCollaborators",
  (props) => <ManagePermissionsPage {...props} />,
);
