"use client";

import clsx from "clsx";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pagination } from "@trussworks/react-uswds";

import Spinner from "src/components/core/Spinner";
import {
  TableCellData,
  TableWithResponsiveHeader,
} from "src/components/core/TableWithResponsiveHeader";

export const PAGE_QUERY_PARAM = "page";
export const PAGINATION_MAX_SLOTS = 7;

export type PaginatedTableResponse<T> = {
  items: T[];
  // total number of pages available from the API
  totalPages: number;
};

// The fetch function is responsible for the sort order and direction,
// the table only ever asks for a page number (1 based).
export type PaginatedTableFetcher<T> = (
  page: number,
) => Promise<PaginatedTableResponse<T>>;

export type PaginatedTableProps<T> = {
  fetchPage: PaginatedTableFetcher<T>;
  // page to show when the URL does not specify a valid one
  initialPage?: number;
  // titles for each column
  columnTitles: ReactNode[];
  // maps one API item to the cells of one table row
  getRowData: (item: T) => ReactNode[];
  // shown when the data can't be fetched
  errorMessage: ReactNode;
  // stable key per row, optional
  getRowKey?: (item: T) => string;
  // shown when the API returns no rows
  emptyMessage?: ReactNode;
  className?: string;
};

// Parses the page query param, anything that is not a positive integer
// falls back to the supplied default.
export const parsePageParam = (
  value: string | null | undefined,
  fallback: number,
): number => {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return parsed >= 1 ? parsed : fallback;
};

export function PaginatedTable<T>({
  fetchPage,
  initialPage = 1,
  columnTitles,
  getRowData,
  errorMessage,
  getRowKey,
  emptyMessage,
  className,
}: PaginatedTableProps<T>) {
  const router = useRouter();
  const pathname = usePathname() || "";
  const searchParams = useSearchParams();

  const requestedPage = parsePageParam(
    searchParams?.get(PAGE_QUERY_PARAM),
    initialPage,
  );

  // result of the most recent completed request, tagged with the page that was
  // requested so we can tell when it is stale (and therefore still loading)
  const [result, setResult] = useState<{
    requestedPage: number;
    shownPage: number;
    items: T[];
    totalPages: number;
    error: boolean;
  } | null>(null);

  const fetchRef = useRef(fetchPage);
  const searchParamsString = searchParams?.toString() ?? "";

  const updateUrl = useCallback(
    (page: number, replace: boolean) => {
      const params = new URLSearchParams(searchParamsString);
      params.set(PAGE_QUERY_PARAM, String(page));
      const url = `${pathname}?${params.toString()}`;
      if (replace) {
        router.replace(url, { scroll: false });
      } else {
        router.push(url, { scroll: false });
      }
    },
    [pathname, router, searchParamsString],
  );
  const updateUrlRef = useRef(updateUrl);
  // page already shown, so an out-of-range URL correction doesn't refetch it
  const shownPageRef = useRef<number | null>(null);

  // keep the latest callbacks without re-running the fetch effect on every render
  useEffect(() => {
    fetchRef.current = fetchPage;
    updateUrlRef.current = updateUrl;
  });

  useEffect(() => {
    if (shownPageRef.current === requestedPage) return;
    let cancelled = false;

    const load = async () => {
      try {
        let page = requestedPage;
        let response = await fetchRef.current(page);
        if (cancelled) return;

        // requested a page past the end: get the last page instead and fix the URL
        if (
          response.totalPages > 0 &&
          page > response.totalPages &&
          response.items.length === 0
        ) {
          page = response.totalPages;
          response = await fetchRef.current(page);
          if (cancelled) return;
          updateUrlRef.current(page, true);
        }

        shownPageRef.current = page;
        setResult({
          requestedPage,
          shownPage: page,
          items: response.items,
          totalPages: response.totalPages,
          error: false,
        });
      } catch (e) {
        if (cancelled) return;
        console.error("Unable to fetch paginated table data", e);
        shownPageRef.current = null;
        setResult({
          requestedPage,
          shownPage: requestedPage,
          items: [],
          totalPages: 0,
          error: true,
        });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [requestedPage]);

  // after an out-of-range correction the URL page changes to shownPage, which
  // is already loaded, so treat that as not loading
  const loading =
    !result ||
    (result.requestedPage !== requestedPage &&
      result.shownPage !== requestedPage);
  const items = result?.items ?? [];
  const totalPages = result?.totalPages ?? 0;
  const currentPage = result?.shownPage ?? requestedPage;
  const error = !loading && (result?.error ?? false);

  if (error) {
    return (
      <Alert
        slim={true}
        headingLevel="h6"
        noIcon={true}
        type="error"
        data-testid="paginated-table-error"
      >
        {errorMessage}
      </Alert>
    );
  }

  const headerContent: TableCellData[] = columnTitles.map((title) => ({
    cellData: title,
  }));
  const tableRowData: TableCellData[][] = items.map((item) =>
    getRowData(item).map((cellData) => ({ cellData })),
  );
  const rowKeys = getRowKey ? items.map(getRowKey) : undefined;

  return (
    <div
      className={clsx("position-relative", className)}
      aria-busy={loading}
      data-testid="paginated-table"
    >
      {loading && (
        <div
          className="display-flex flex-justify-center padding-y-2"
          data-testid="paginated-table-loading"
        >
          <Spinner />
        </div>
      )}
      {!loading && items.length === 0 && emptyMessage ? (
        <div data-testid="paginated-table-empty">{emptyMessage}</div>
      ) : (
        <div className={clsx({ "opacity-50": loading })}>
          <TableWithResponsiveHeader
            headerContent={headerContent}
            tableRowData={tableRowData}
            rowKeys={rowKeys}
          />
        </div>
      )}
      {(totalPages > 0 || loading) && (
        <Pagination
          className={clsx("grants-pagination", { disabled: loading })}
          aria-disabled={loading}
          pathname={pathname}
          totalPages={Math.max(totalPages, 1)}
          currentPage={currentPage}
          maxSlots={PAGINATION_MAX_SLOTS}
          onClickNext={() =>
            !loading && updateUrl(Math.min(currentPage + 1, totalPages), false)
          }
          onClickPrevious={() =>
            !loading && updateUrl(Math.max(currentPage - 1, 1), false)
          }
          onClickPageNumber={(_event: React.MouseEvent, page: number) =>
            !loading && updateUrl(page, false)
          }
        />
      )}
    </div>
  );
}
