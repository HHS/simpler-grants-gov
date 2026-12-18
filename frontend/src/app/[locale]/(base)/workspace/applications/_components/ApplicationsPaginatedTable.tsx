"use client";

import { fetchApplicationsPageAction } from "src/app/[locale]/(base)/workspace/applications/actions";
import {
  ApplicationDetail,
  ApplicationStatus,
} from "src/types/applicationResponseTypes";
import { TFn } from "src/types/intl";
import { formatDate } from "src/utils/dateUtil";

import { useTranslations } from "next-intl";

import {
  PaginatedTable,
  PaginatedTableResponse,
} from "src/components/core/PaginatedTable";
import { TableCellData } from "src/components/core/TableWithResponsiveHeader";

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

const mapApplicationRow = (
  application: ApplicationDetail,
  t: TFn,
): TableCellData[] => [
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

export interface ApplicationsPaginatedTableProps {
  initialPage: number;
  initialData: PaginatedTableResponse<ApplicationDetail>;
}

export function ApplicationsPaginatedTable({
  initialPage,
  initialData,
}: ApplicationsPaginatedTableProps) {
  const t = useTranslations();

  const headerTitles: TableCellData[] = [
    { cellData: t("Applications.tableHeadings.closeDate") },
    { cellData: t("Applications.tableHeadings.status") },
    { cellData: t("Applications.tableHeadings.applicationName") },
    { cellData: t("Applications.tableHeadings.type") },
    { cellData: t("Applications.tableHeadings.opportunity") },
  ];

  return (
    <PaginatedTable<ApplicationDetail>
      fetchPage={fetchApplicationsPageAction}
      headerContent={headerTitles}
      mapRow={(application) => mapApplicationRow(application, t)}
      getRowKey={(application) => application.application_id}
      initialPage={initialPage}
      initialData={initialData}
      errorMessage={t("Applications.errorMessage")}
      emptyState={<NoStartedApplications />}
      renderSummary={(info) => (
        <span className="font-sans-lg text-bold">
          {t("Applications.numApplications", { num: info.total_records })}
        </span>
      )}
    />
  );
}
