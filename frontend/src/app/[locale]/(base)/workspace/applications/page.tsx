import { ApplicationsPaginatedTable } from "src/app/[locale]/(base)/workspace/applications/_components/ApplicationsPaginatedTable";
import { UnauthorizedError } from "src/errors";
import { fetchApplicationsPaginated } from "src/services/fetch/fetchers/userApplicationsFetcher";
import { ApplicationDetail } from "src/types/applicationResponseTypes";
import { LocalizedPageProps } from "src/types/intl";

import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { PropsWithChildren, Suspense } from "react";
import { Alert, AlertText, GridContainer } from "@trussworks/react-uswds";

import Breadcrumbs from "src/components/core/Breadcrumbs";
import {
  PaginatedTableResponse,
  parsePageParam,
} from "src/components/core/PaginatedTable";

export const dynamic = "force-dynamic";

const ApplicationsPageWrapper = ({ children }: PropsWithChildren) => {
  const t = useTranslations("Applications");
  return (
    <GridContainer>
      <Breadcrumbs
        breadcrumbList={[
          {
            title: t("breadcrumbWorkspace"),
            path: `/workspace`,
          },
          {
            title: t("breadcrumbApplications"),
          },
        ]}
      />
      <h1 className="margin-top-0 margin-bottom-7">{t("pageHeading")}</h1>
      {children}
    </GridContainer>
  );
};

const ApplicationsErrorPage = () => {
  const t = useTranslations("Applications");

  return (
    <ApplicationsPageWrapper>
      <div className="margin-bottom-15">
        <Alert slim={true} noIcon={true} type="error">
          <AlertText>{t("errorMessage")}</AlertText>
        </Alert>
      </div>
    </ApplicationsPageWrapper>
  );
};

type ApplicationsPageProps = LocalizedPageProps & {
  searchParams?: Promise<{ page?: string }>;
};

export default async function Applications({
  params,
  searchParams,
}: ApplicationsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const initialPage = parsePageParam(resolvedSearchParams?.page, 1);

  let initialData: PaginatedTableResponse<ApplicationDetail>;
  try {
    initialData = await fetchApplicationsPaginated(initialPage);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    return <ApplicationsErrorPage />;
  }

  return (
    <ApplicationsPageWrapper>
      <Suspense>
        <ApplicationsPaginatedTable
          initialPage={initialPage}
          initialData={initialData}
        />
      </Suspense>
    </ApplicationsPageWrapper>
  );
}
