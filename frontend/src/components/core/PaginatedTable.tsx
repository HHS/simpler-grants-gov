"use client";

import clsx from "clsx";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ReactNode, useState } from "react";
import { Alert, Pagination } from "@trussworks/react-uswds";

import Spinner from "src/components/core/Spinner";
import {
  TableCellData,
  TableWithResponsiveHeader,
} from "src/components/core/TableWithResponsiveHeader";

// USWDS pagination renders at most 7 slots (page numbers / overflow indicators)
// see https://designsystem.digital.gov/components/pagination/
export const PAGINATED_TABLE_MAX_SLOTS = 7;

export const PAGE_QUERY_PARAM = "page";

/**
 * Resolves the current page number from a `page` query param value.
 * Defaults to page 1 when the param is missing or is not a positive integer,
 * so a URL without search parameters starts on the first page.
 */
export const resolvePageNumber = (
  pageParam?: string | string[] | null,
): number => {
  const value = Array.isArray(pageParam) ? pageParam[0] : pageParam;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
};

// shown when a link to a page past the end of the data is followed and the
// last available page is displayed instead - wording from #8335
export const LAST_PAGE_MESSAGE =
  "The results have changed since this link was created. You’re now viewing the last available page.";

/**
 * Whether the requested page is past the end of the paginated data, based on
 * the total page count reported by the API. When this is true the caller
 * should fetch the last page (totalPages) instead and display it along with
 * LAST_PAGE_MESSAGE.
 */
export const isPageOutOfRange = (page: number, totalPages: number): boolean =>
  totalPages > 0 && page > totalPages;

export type PaginatedTableProps = {
  // column title mapping for the table header
  headerContent: TableCellData[];
  // data mapping for the rows of the current page
  tableRowData: TableCellData[][];
  // stable ids for each row, passed through to the underlying table
  rowKeys?: string[];
  // current page, 1-indexed, expected to be derived from the URL search params
  page: number;
  // total number of pages available from the API for the current query
  totalPages: number;
  // when provided, rendered in place of the table - use for fetch failures
  errorMessage?: ReactNode;
  // when provided, rendered in place of the table when a page returns no rows
  emptyContent?: ReactNode;
  // whether page data is currently being fetched - shows a loading indicator
  // and disables the pagination controls while true
  loading?: boolean;
  // custom loading indicator, defaults to a spinner with loading text
  loadingContent?: ReactNode;
  // when provided, rendered as a notice above the table - use with
  // LAST_PAGE_MESSAGE when the requested page was past the end of the data
  // and the last available page is being shown instead
  lastPageMessage?: ReactNode;
  paginationClassName?: string;
};

/**
 * A generalized responsive table with USWDS pagination, built on top of
 * TableWithResponsiveHeader. The current page is driven by the `page` URL
 * search param, following Next.js searchParams conventions: navigating to a
 * new page updates the URL, which re-renders the parent with the new page of
 * data. Only one PaginatedTable should be rendered per page, since the page
 * state lives in the URL.
 */
export const PaginatedTable = ({
  headerContent,
  tableRowData,
  rowKeys,
  page,
  totalPages,
  errorMessage,
  emptyContent,
  loading = false,
  loadingContent,
  lastPageMessage,
  paginationClassName,
}: PaginatedTableProps) => {
  const router = useRouter();
  const pathname = usePathname() || "";
  const searchParams = useSearchParams();

  // navigating to a new page triggers a fetch for that page's data, which can
  // be slow - track the page being navigated to so the table shows its
  // loading state until the parent renders that page's data
  const [pendingPage, setPendingPage] = useState<number | null>(null);
  const isNavigating = pendingPage !== null && pendingPage !== page;

  const isLoading = loading || isNavigating;

  const updatePage = (newPage: number) => {
    // page controls are disabled while loading, so ignore any further
    // navigation until the in-flight page has loaded
    if (isLoading) {
      return;
    }
    setPendingPage(newPage);
    const params = new URLSearchParams(searchParams?.toString());
    params.set(PAGE_QUERY_PARAM, String(newPage));
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  if (errorMessage) {
    return <>{errorMessage}</>;
  }

  if (!tableRowData.length && emptyContent && !isLoading) {
    return <>{emptyContent}</>;
  }

  return (
    <div aria-busy={isLoading}>
      {lastPageMessage && (
        <Alert
          className="margin-bottom-2"
          headingLevel="h4"
          slim={true}
          type="info"
        >
          {lastPageMessage}
        </Alert>
      )}
      {isLoading &&
        (loadingContent ?? (
          <div
            className="display-flex flex-align-center margin-y-2"
            data-testid="paginated-table-loading"
          >
            <Spinner className="margin-right-1" />
            <span>Loading the table...</span>
          </div>
        ))}
      <TableWithResponsiveHeader
        headerContent={headerContent}
        tableRowData={tableRowData}
        rowKeys={rowKeys}
      />
      {totalPages > 0 && (
        <Pagination
          className={clsx(
            "grants-pagination",
            { disabled: isLoading },
            paginationClassName,
          )}
          aria-disabled={isLoading}
          pathname={pathname}
          totalPages={totalPages}
          currentPage={page}
          maxSlots={PAGINATED_TABLE_MAX_SLOTS}
          onClickNext={() => updatePage(page + 1)}
          onClickPrevious={() => updatePage(page - 1)}
          onClickPageNumber={(_event: React.MouseEvent, pageNumber: number) =>
            updatePage(pageNumber)
          }
        />
      )}
    </div>
  );
};
