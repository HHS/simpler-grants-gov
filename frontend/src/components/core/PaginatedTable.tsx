import {
  ForbiddenError,
  MissingAuthError,
  UnauthorizedError,
} from "src/errors";
import { PaginatedTablePage } from "src/types/paginatedTable";
import { getTablePage, loadTablePage } from "src/utils/paginatedTableUtils";

import { unstable_rethrow } from "next/navigation";
import { ReactNode, Suspense } from "react";
import { Alert } from "@trussworks/react-uswds";

import { PaginatedTableClient } from "src/components/core/PaginatedTableClient";
import { PaginatedTableLoading } from "src/components/core/PaginatedTableLoading";
import {
  TableCellData,
  TableWithResponsiveHeader,
} from "src/components/core/TableWithResponsiveHeader";

export type PaginatedTableProps<T> = {
  fetchPage: (page: number) => Promise<PaginatedTablePage<T>>;
  page?: string | string[];
  headerContent: TableCellData[];
  getRowData: (item: T) => TableCellData[];
  getRowKey: (item: T) => string;
  errorMessage: ReactNode;
  emptyState: ReactNode;
  loadingMessage: string;
  lastPageMessage: string;
  label: string;
  paginationLabel: string;
  renderSummary?: (totalRecords: number) => ReactNode;
};

export { PaginatedTableLoading } from "src/components/core/PaginatedTableLoading";

export const ResolvedPaginatedTable = async <T,>({
  fetchPage,
  page,
  headerContent,
  getRowData,
  getRowKey,
  errorMessage,
  emptyState,
  loadingMessage,
  lastPageMessage,
  label,
  paginationLabel,
  renderSummary,
}: PaginatedTableProps<T>) => {
  let result;
  try {
    result = await loadTablePage(fetchPage, getTablePage(page));
  } catch (error) {
    // Redirects, notFound and dynamic-rendering signals belong to Next.js.
    unstable_rethrow(error);
    if (
      error instanceof UnauthorizedError ||
      error instanceof MissingAuthError ||
      error instanceof ForbiddenError
    ) {
      throw error;
    }
    return (
      <Alert type="error" slim noIcon headingLevel="h2" role="alert">
        {errorMessage}
      </Alert>
    );
  }

  return (
    <PaginatedTableClient
      requestedPage={getTablePage(page)}
      currentPage={result.page}
      totalPages={result.totalPages}
      correctPage={result.correctPage}
      label={label}
      paginationLabel={paginationLabel}
      loadingMessage={loadingMessage}
    >
      {result.showLastPageMessage && (
        <Alert type="info" slim headingLevel="h2">
          {lastPageMessage}
        </Alert>
      )}
      {renderSummary?.(result.totalRecords)}
      {result.data.length ? (
        <TableWithResponsiveHeader
          headerContent={headerContent}
          tableRowData={result.data.map(getRowData)}
          rowKeys={result.data.map(getRowKey)}
        />
      ) : (
        emptyState
      )}
    </PaginatedTableClient>
  );
};

/** Server component: keep fetchers and row-mapping functions on the server. */
export const PaginatedTable = <T,>(props: PaginatedTableProps<T>) => (
  <Suspense fallback={<PaginatedTableLoading message={props.loadingMessage} />}>
    <ResolvedPaginatedTable {...props} />
  </Suspense>
);
