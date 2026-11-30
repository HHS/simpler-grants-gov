"use client";

import clsx from "clsx";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ReactNode } from "react";
import { Pagination } from "@trussworks/react-uswds";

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
  paginationClassName,
}: PaginatedTableProps) => {
  const router = useRouter();
  const pathname = usePathname() || "";
  const searchParams = useSearchParams();

  const updatePage = (newPage: number) => {
    const params = new URLSearchParams(searchParams?.toString());
    params.set(PAGE_QUERY_PARAM, String(newPage));
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  if (errorMessage) {
    return <>{errorMessage}</>;
  }

  if (!tableRowData.length && emptyContent) {
    return <>{emptyContent}</>;
  }

  return (
    <>
      <TableWithResponsiveHeader
        headerContent={headerContent}
        tableRowData={tableRowData}
        rowKeys={rowKeys}
      />
      {totalPages > 0 && (
        <Pagination
          className={clsx("grants-pagination", paginationClassName)}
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
    </>
  );
};
