import { MissingAuthError, UnauthorizedError } from "src/errors";
import { logger } from "src/services/logger/simplerLogger";

import { getTranslations } from "next-intl/server";

import { PaginatedTableControls } from "src/components/core/paginatedTable/PaginatedTableControls";
import { PaginatedTableError } from "src/components/core/paginatedTable/PaginatedTableError";
import { PaginatedTableProps } from "src/components/core/paginatedTable/paginatedTableTypes";
import {
  fetchPageWithLastPageFallback,
  pageParamNeedsUrlSync,
} from "src/components/core/paginatedTable/paginatedTableUtils";
import {
  TableCellData,
  TableWithResponsiveHeader,
} from "src/components/core/TableWithResponsiveHeader";

// Table plus USWDS pagination for any endpoint that already returns pages.
// Constraints from the paginated-table work:
// - sort order is fixed inside fetchPage
// - one of these tables per route, because the page index lives in `?page=`
// - the surrounding page, not this table, decides who is allowed to see the data
export async function PaginatedTable<T>({
  fetchPage,
  page,
  pageParam,
  headerContent,
  mapRowData,
  getRowKey,
  errorMessage,
  emptyState = null,
  renderSummary,
}: PaginatedTableProps<T>) {
  let resolved;
  try {
    resolved = await fetchPageWithLastPageFallback(fetchPage, page);
  } catch (error) {
    if (
      error instanceof MissingAuthError ||
      error instanceof UnauthorizedError
    ) {
      throw error;
    }
    logger.error({ err: error }, "Unable to fetch data for paginated table");
    return <PaginatedTableError message={errorMessage} />;
  }

  const { page: result, pageNumber, correctedFrom } = resolved;
  const rows = result.data ?? [];
  const corrected = correctedFrom !== undefined;
  const syncUrl = corrected || pageParamNeedsUrlSync(pageParam, pageNumber);
  const t = await getTranslations("PaginatedTable");
  const lastPageNotice = corrected ? t("lastPageNotice") : undefined;

  if (!rows.length) {
    if (!syncUrl) {
      return <>{emptyState}</>;
    }
    // Still correct the URL when the recovered page has no rows.
    return (
      <PaginatedTableControls
        page={pageNumber}
        totalPages={0}
        syncUrl
        lastPageNotice={lastPageNotice}
      >
        {emptyState}
      </PaginatedTableControls>
    );
  }

  const totalPages = Math.max(result.pagination_info?.total_pages ?? 1, 1);
  const tableRowData: TableCellData[][] = rows.map(mapRowData);

  return (
    <PaginatedTableControls
      page={pageNumber}
      totalPages={totalPages}
      syncUrl={syncUrl}
      summary={renderSummary?.(result.pagination_info)}
      lastPageNotice={lastPageNotice}
    >
      <TableWithResponsiveHeader
        headerContent={headerContent}
        tableRowData={tableRowData}
        rowKeys={getRowKey ? rows.map(getRowKey) : undefined}
      />
    </PaginatedTableControls>
  );
}
