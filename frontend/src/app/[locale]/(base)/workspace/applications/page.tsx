import { UnauthorizedError } from "src/errors";
import { fetchApplicationsPaginated } from "src/services/fetch/fetchers/userApplicationsFetcher";
import { ApplicationDetail } from "src/types/applicationResponseTypes";
import { OptionalStringDict } from "src/types/generalTypes";
import { LocalizedPageProps } from "src/types/intl";

import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { PropsWithChildren } from "react";
import { Alert, AlertText, GridContainer } from "@trussworks/react-uswds";

import Breadcrumbs from "src/components/core/Breadcrumbs";
import type { PaginatedTableResponse } from "src/components/core/PaginatedTable";
import { ApplicationsPaginatedTable } from "./_components/ApplicationsPaginatedTable";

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

const NoStartedApplications = () => {
  const t = useTranslations("Applications.noApplicationsMessage");

  return (
    <div className="margin-bottom-15">
      <div className="font-sans-xl text-bold margin-bottom-3">
        {t("primary")}
      </div>
      <div>{t("secondary")}</div>
    </div>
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

const ApplicationsCount = ({ totalRecords }: { totalRecords: number }) => {
  const t = useTranslations();

  return (
    <span className="font-sans-lg text-bold">
      {t("Applications.numApplications", { num: totalRecords })}
    </span>
  );
};

/** Parse the 1-indexed `page` query param, falling back to the first page. */
const parsePageParam = (value: string | undefined): number => {
  const parsed = value ? Number(value) : Number.NaN;
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
};

type ApplicationsPageProps = LocalizedPageProps & {
  searchParams: Promise<OptionalStringDict>;
};

export default async function Applications({
  params,
  searchParams,
}: ApplicationsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const resolvedSearchParams = await searchParams;
  const page = parsePageParam(resolvedSearchParams.page);

  let initialData: PaginatedTableResponse<ApplicationDetail> | undefined;
  try {
    initialData = await fetchApplicationsPaginated(page);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    return <ApplicationsErrorPage />;
  }

  if (!initialData) {
    return <ApplicationsErrorPage />;
  }

  const totalRecords = initialData.paginationInfo.total_records;

  return (
    <ApplicationsPageWrapper>
      {totalRecords === 0 ? (
        <NoStartedApplications />
      ) : (
        <div>
          <ApplicationsCount totalRecords={totalRecords} />
          <ApplicationsPaginatedTable
            initialPage={page}
            initialData={initialData}
          />
        </div>
      )}
    </ApplicationsPageWrapper>
  );
}
