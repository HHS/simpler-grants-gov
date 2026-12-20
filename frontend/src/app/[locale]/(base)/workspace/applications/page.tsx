import { MissingAuthError, UnauthorizedError } from "src/errors";
import { fetchApplicationsPage } from "src/services/fetch/fetchers/userApplicationsFetcher";
import {
  ApplicationDetail,
  ApplicationStatus,
} from "src/types/applicationResponseTypes";
import { LocalizedPageProps, TFn } from "src/types/intl";
import { formatDate } from "src/utils/dateUtil";

import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PropsWithChildren } from "react";
import { GridContainer } from "@trussworks/react-uswds";

import Breadcrumbs from "src/components/core/Breadcrumbs";
import { PaginatedTable } from "src/components/core/paginatedTable/PaginatedTable";
import { parsePageParam } from "src/components/core/paginatedTable/paginatedTableUtils";
import { TableCellData } from "src/components/core/TableWithResponsiveHeader";
import { UnauthenticatedMessage } from "src/components/core/UnauthenticatedMessage";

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

const toTableRow = (
  application: ApplicationDetail,
  t: TFn,
): TableCellData[] => {
  return [
    { cellData: formatDate(application.competition.closing_date) },
    {
      cellData:
        application.application_status === ApplicationStatus.IN_PROGRESS
          ? t("Applications.tableContents.draft")
          : t("Applications.tableContents.submitted"),
    },
    {
      cellData: (
        <a href={`/workspace/applications/${application.application_id}`}>
          {application.application_name}
        </a>
      ),
    },
    {
      cellData: application.organization
        ? application.organization.sam_gov_entity.legal_business_name
        : t("Applications.tableContents.individual"),
    },
    {
      cellData: (
        <div>
          <a
            href={`/opportunity/${application.competition.opportunity.opportunity_id}`}
          >
            {application.competition.opportunity.opportunity_title}
          </a>
          <div className="font-sans-3xs">
            <span className="text-bold">
              {t("Applications.tableContents.agency")}{" "}
            </span>
            {application.competition.opportunity.agency_name}
          </div>
        </div>
      ),
    },
  ];
};

type ApplicationsPageProps = LocalizedPageProps & {
  searchParams?: Promise<{ page?: string | string[] }>;
};

export default async function Applications({
  params,
  searchParams,
}: ApplicationsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const requestedPage = parsePageParam(resolvedSearchParams.page);

  const headerTitles: TableCellData[] = [
    { cellData: t("Applications.tableHeadings.closeDate") },
    { cellData: t("Applications.tableHeadings.status") },
    { cellData: t("Applications.tableHeadings.applicationName") },
    { cellData: t("Applications.tableHeadings.type") },
    { cellData: t("Applications.tableHeadings.opportunity") },
  ];

  const emptyState = <NoStartedApplications />;
  const renderSummary = (paginationInfo: { total_records: number }) => (
    <span className="font-sans-lg text-bold">
      {t("Applications.numApplications", {
        num: paginationInfo.total_records,
      })}
    </span>
  );

  let table;
  try {
    table = await PaginatedTable({
      fetchPage: fetchApplicationsPage,
      page: requestedPage,
      pageParam: resolvedSearchParams.page,
      headerContent: headerTitles,
      mapRowData: (application) => toTableRow(application, t),
      getRowKey: (application) => application.application_id,
      errorMessage: t("Applications.errorMessage"),
      emptyState,
      renderSummary,
    });
  } catch (error) {
    if (
      error instanceof MissingAuthError ||
      error instanceof UnauthorizedError
    ) {
      return <UnauthenticatedMessage />;
    }
    throw error;
  }

  return <ApplicationsPageWrapper>{table}</ApplicationsPageWrapper>;
}
