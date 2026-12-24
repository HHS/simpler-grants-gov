import { ReactNode } from "react";

import { TableCellData } from "src/components/core/TableWithResponsiveHeader";

// The fields this component reads from an API pagination_info object.
// Sort order stays inside the fetcher; this component does not sort or filter.
export type PaginatedTablePaginationInfo = {
  page_offset: number;
  page_size: number;
  total_pages: number;
  total_records: number;
};

export type PaginatedTablePage<T> = {
  data: T[];
  pagination_info: PaginatedTablePaginationInfo;
};

// One page of results. Fixed sort order and any filters belong in the fetcher.
export type PaginatedTableFetcher<T> = (
  page: number,
) => Promise<PaginatedTablePage<T>>;

export type PaginatedTableProps<T> = {
  fetchPage: PaginatedTableFetcher<T>;
  // 1-based page to request. Parse the `page` search param with parsePageParam.
  page: number;
  // Raw `page` search param, when the caller has one. Used only to correct the
  // URL after an invalid or out-of-range value. Omit it for a fixed first page.
  pageParam?: string | string[] | null;
  headerContent: TableCellData[];
  mapRowData: (item: T, index: number) => TableCellData[];
  getRowKey?: (item: T) => string;
  // Shown in place of the table when the fetch fails.
  errorMessage: ReactNode;
  // Shown in place of the table when the data set is empty.
  emptyState?: ReactNode;
  renderSummary?: (paginationInfo: PaginatedTablePaginationInfo) => ReactNode;
};
