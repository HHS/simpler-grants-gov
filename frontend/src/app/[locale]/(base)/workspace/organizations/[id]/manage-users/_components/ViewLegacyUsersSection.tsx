import { getTranslations } from "next-intl/server";
import Link from "next/link";

import { USWDSIcon } from "src/components/core/USWDSIcon";

// Links to the organization's users from the classic Grants.gov, which opens
// in a new tab so the admin keeps their place on this page.
export async function ViewLegacyUsersSection({
  organizationId,
}: {
  organizationId: string;
}) {
  const t = await getTranslations("ManageUsers.legacyUsers");
  return (
    <section
      className="border-2px border-primary radius-md padding-2 margin-bottom-4"
      data-testid="view-legacy-users-section"
    >
      <h2 className="margin-top-0 margin-bottom-1 font-sans-lg">
        {t("heading")}
      </h2>
      <Link
        href={`/workspace/organizations/${organizationId}/manage-users/legacy`}
        target="_blank"
        rel="noopener noreferrer"
        className="usa-link"
      >
        {t("link")}
        <span className="usa-sr-only"> {t("opensInNewTab")}</span>
        <USWDSIcon name="launch" className="margin-left-05 text-middle" />
      </Link>
    </section>
  );
}
