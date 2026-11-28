import { UnauthorizedError } from "src/errors";
import {
  fetchApplications,
  PaginatedApplications,
} from "src/services/fetch/fetchers/userApplicationsFetcher";
import {
  ApplicationDetail,
  ApplicationStatus,
} from "src/types/applicationResponseTypes";
import { LocalizedPageProps, TFn } from "src/types/intl";
import { formatDate } from "src/utils/dateUtil";

import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { PropsWithChildren } from "react";
import { Alert, GridContainer } from "@trussworks/react-uswds";

import OpportunitiesPagination from "src/app/[locale]/(base)/workspace/saved-search-queries/_components/OpportunitiesPagination";
import Breadcrumbs from "src/components/core/Breadcrumbs";
import {
  TableCellData,
  TableWithResponsiveHeader,
} from "src/components/core/TableWithResponsiveHeader";

const ApplicationsPageWrapper = ({ children }: PropsWithChildren) => {
  const t = useTranslations("Applications");
  return (
    <GridContainer>
      <Breadcrumbs
        breadcrumbList={[
          { title: t("breadcrumbWorkspace"), path: `/workspace` },
          { title: t("breadcrumbApplications") },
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
        <Alert slim={true} headingLevel="h6" noIcon={true} type="error">
          {t("errorMessage")}
        </Alert>
      </div>
    </ApplicationsPageWrapper>
  );
};

const transformTableRowData = (
  userApplications: ApplicationDetail[],
  t: TFn,
) => {
  return userApplications.map((application: ApplicationDetail) => {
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
  });
};

const ApplicationsTable = ({
  applications,
  totalPages,
  totalRecords,
}: PaginatedApplications) => {
  const t = useTranslations();

  const headerTitles: TableCellData[] = [
    { cellData: t("Applications.tableHeadings.closeDate") },
    { cellData: t("Applications.tableHeadings.status") },
    { cellData: t("Applications.tableHeadings.applicationName") },
    { cellData: t("Applications.tableHeadings.type") },
    { cellData: t("Applications.tableHeadings.opportunity") },
  ];

  return (
    <div>
      <span className="font-sans-lg text-bold">
        {t("Applications.numApplications", { num: totalRecords })}
      </span>

      <TableWithResponsiveHeader
        headerContent={headerTitles}
        tableRowData={transformTableRowData(applications, t)}
      />

      {totalPages > 1 && <OpportunitiesPagination totalPages={totalPages} />}
    </div>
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

   const { page } = (await searchParams) ?? {};
  const currentPage = Math.max(1, Number(page) || 1);

  let result: PaginatedApplications;
  try {
    result = await fetchApplications(currentPage);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    return <ApplicationsErrorPage />;
  }

  return (
    <ApplicationsPageWrapper>
      {result.applications?.length ? (
        <ApplicationsTable {...result} />
      ) : (
        <NoStartedApplications />
      )}
    </ApplicationsPageWrapper>
  );
}