"use client";

import { fetchApplicationsPageAction } from "src/app/[locale]/(base)/workspace/applications/actions";
import {
  ApplicationDetail,
  ApplicationStatus,
} from "src/types/applicationResponseTypes";
import { formatDate } from "src/utils/dateUtil";

import { useTranslations } from "next-intl";

import {
  PaginatedTable,
  PaginatedTableResponse,
} from "src/components/core/PaginatedTable";
import { TableCellData } from "src/components/core/TableWithResponsiveHeader";

interface ApplicationsPaginatedTableProps {
  /** Page the server fetched for the first paint. */
  initialPage: number;
  /** The server-fetched page plus its pagination metadata. */
  initialData: PaginatedTableResponse<ApplicationDetail>;
}

/**
 * Client-side wrapper that feeds the applications data into the general-use
 * PaginatedTable. Row rendering matches the workspace applications list:
 * closing date, status, name (link), applicant type, and opportunity (link).
 */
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

  const mapRow = (application: ApplicationDetail): TableCellData[] => [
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

  return (
    <PaginatedTable<ApplicationDetail>
      fetchPage={fetchApplicationsPageAction}
      headerContent={headerTitles}
      mapRow={mapRow}
      getRowKey={(application) => application.application_id}
      initialPage={initialPage}
      initialData={initialData}
      errorMessage={t("Applications.errorMessage")}
    />
  );
}
