import { UnauthorizedError } from "src/errors";
import {
  ApplicationsPage,
  fetchApplicationsPage,
} from "src/services/fetch/fetchers/userApplicationsFetcher";
import {
  ApplicationDetail,
  ApplicationStatus,
} from "src/types/applicationResponseTypes";
import { OptionalStringDict } from "src/types/generalTypes";
import { LocalizedPageProps, TFn } from "src/types/intl";
import { formatDate } from "src/utils/dateUtil";

import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { PropsWithChildren } from "react";
import { Alert, AlertText, GridContainer } from "@trussworks/react-uswds";

import Breadcrumbs from "src/components/core/Breadcrumbs";
import { ClientSideUrlUpdater } from "src/components/core/ClientSideUrlUpdater";
import {
  isPageOutOfRange,
  LAST_PAGE_MESSAGE,
  PAGE_QUERY_PARAM,
  PaginatedTable,
  resolvePageNumber,
} from "src/components/core/PaginatedTable";
import { TableCellData } from "src/components/core/TableWithResponsiveHeader";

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
  userApplications,
  totalApplications,
  page,
  totalPages,
  lastPageMessage,
}: {
  userApplications: ApplicationDetail[];
  totalApplications: number;
  page: number;
  totalPages: number;
  lastPageMessage?: string;
}) => {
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
        {t("Applications.numApplications", { num: totalApplications })}
      </span>

      <PaginatedTable
        headerContent={headerTitles}
        tableRowData={transformTableRowData(userApplications, t)}
        page={page}
        totalPages={totalPages}
        lastPageMessage={lastPageMessage}
      />
    </div>
  );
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

  const page = resolvePageNumber((await searchParams)?.[PAGE_QUERY_PARAM]);

  let applicationsPage: ApplicationsPage;
  try {
    applicationsPage = await fetchApplicationsPage(page);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    return <ApplicationsErrorPage />;
  }

  const totalPages = applicationsPage.paginationInfo?.total_pages ?? 1;
  const totalApplications =
    applicationsPage.paginationInfo?.total_records ??
    applicationsPage.applications.length;

  let { applications: userApplications } = applicationsPage;
  let currentPage = page;
  let wentToLastPage = false;

  // the requested page is past the end of the data (e.g. a link created when
  // there were more applications) - fetch the last available page instead
  // and let the user know, per #8335
  if (isPageOutOfRange(page, totalPages)) {
    try {
      const lastPage = await fetchApplicationsPage(totalPages);
      userApplications = lastPage.applications;
      currentPage = totalPages;
      wentToLastPage = true;
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      return <ApplicationsErrorPage />;
    }
  }

  return (
    <ApplicationsPageWrapper>
      {userApplications?.length ? (
        <>
          {wentToLastPage && (
            <ClientSideUrlUpdater
              param={PAGE_QUERY_PARAM}
              value={String(totalPages)}
            />
          )}
          <ApplicationsTable
            userApplications={userApplications}
            totalApplications={totalApplications}
            page={currentPage}
            totalPages={totalPages}
            lastPageMessage={wentToLastPage ? LAST_PAGE_MESSAGE : undefined}
          />
        </>
      ) : (
        <NoStartedApplications />
      )}
    </ApplicationsPageWrapper>
  );
}
