"use client";

import clsx from "clsx";

import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pagination } from "@trussworks/react-uswds";

import {
  TableCellData,
  TableWithResponsiveHeader,
} from "./TableWithResponsiveHeader";

/**
 * Pagination metadata returned alongside a page of records. Mirrors the
 * subset of the API's `pagination_info` that the table needs to render
 * controls and correct out-of-range requests.
 */
export interface PaginatedTablePaginationInfo {
  page_offset: number;
  page_size: number;
  total_pages: number;
  total_records: number;
}

/** A single page of records plus the metadata describing the whole set. */
export interface PaginatedTableResponse<T> {
  data: T[];
  paginationInfo: PaginatedTablePaginationInfo;
}

export interface PaginatedTableProps<T> {
  /**
   * Fetches one 1-indexed page of records. Any fixed sort order/direction is
   * configured inside the fetcher; the table only drives the page number.
   */
  fetchPage: (page: number) => Promise<PaginatedTableResponse<T>>;
  /** Column headers, rendered through TableWithResponsiveHeader. */
  headerContent: TableCellData[];
  /** Maps one record to its row of cells. */
  mapRow: (item: T) => TableCellData[];
  /** Stable id for a record, so row state survives reordering. */
  getRowKey: (item: T) => string;
  /**
   * Page to render on first paint. The server reads the `page` query param and
   * passes it here, so deep links and server-rendered first paint line up and
   * there is no client/server mismatch on the starting page.
   */
  initialPage?: number;
  /**
   * Data the server already fetched for `initialPage`. When it matches the
   * page being rendered, the first client fetch is skipped.
   */
  initialData?: PaginatedTableResponse<T>;
  /** Shown when a fetch fails. */
  errorMessage: string;
  /** Shown when the set is empty (e.g. a friendly "none yet" message). */
  emptyState?: ReactNode;
  /** Accessible label while a page is loading. */
  loadingMessage?: string;
  /** Shown when an out-of-range page was corrected to the last page. */
  lastPageNoticeMessage?: string;
  /** Number of page buttons shown around the current page. */
  maxSlots?: number;
  /** Keep the `page` query param in sync with the rendered page. */
  syncUrl?: boolean;
  className?: string;
  paginationClassName?: string;
}

const DEFAULT_MAX_SLOTS = 7;
const PAGE_PARAM = "page";

/**
 * A general-use paginated table.
 *
 * Renders a responsive header table (see TableWithResponsiveHeader) with
 * USWDS pagination controls, and owns the full page lifecycle client-side:
 *  - first paint uses server-provided `initialData` when it matches the page
 *  - page changes fetch through `fetchPage` and update the `page` query param
 *  - a request beyond the last page is corrected to the last page (#8335)
 *  - loading, error, and empty states are handled internally
 *
 * The starting page comes from the server (which reads the `page` query param)
 * via `initialPage`, and later page changes are written to the URL through the
 * History API rather than a router. That keeps the component free of router
 * state, so it renders identically on the server, in the app, and in isolated
 * contexts such as Storybook.
 *
 * Constraints (per the originating issue): one paginated table per page,
 * fixed sort order, and page-level (not row-level) permission gating.
 */
export function PaginatedTable<T>({
  fetchPage,
  headerContent,
  mapRow,
  getRowKey,
  initialPage = 1,
  initialData,
  errorMessage,
  emptyState,
  loadingMessage,
  lastPageNoticeMessage,
  maxSlots = DEFAULT_MAX_SLOTS,
  syncUrl = true,
  className,
  paginationClassName,
}: PaginatedTableProps<T>) {
  const t = useTranslations("PaginatedTable");
  // Current path, used only for the pagination control's link target. Safe to
  // read on the server and in isolated contexts (falls back to "/").
  const pathname = usePathname() || "/";

  // Reuse server-fetched data only when it is for the page we're rendering AND
  // actually contains rows. An empty page for a non-empty result set means the
  // requested page was out of range, so we skip the "match" and let the fetch
  // + last-page correction below take over (#8335).
  const initialDataMatches =
    initialData !== undefined &&
    initialData.data.length > 0 &&
    initialData.paginationInfo.page_offset === initialPage;

  const [currentPage, setCurrentPage] = useState<number>(initialPage);
  const [rows, setRows] = useState<T[]>(
    initialDataMatches ? initialData.data : [],
  );
  const [paginationInfo, setPaginationInfo] =
    useState<PaginatedTablePaginationInfo | null>(
      initialDataMatches ? initialData.paginationInfo : null,
    );
  const [isLoading, setIsLoading] = useState<boolean>(!initialDataMatches);
  const [hasError, setHasError] = useState<boolean>(false);
  const [hasLoaded, setHasLoaded] = useState<boolean>(initialDataMatches);
  const [showLastPageNotice, setShowLastPageNotice] = useState(false);

  // Guard against out-of-order responses and updates after unmount.
  const requestIdRef = useRef(0);
  const isMountedRef = useRef(true);
  // Set when the next currentPage change should not trigger a fetch: either we
  // are reusing server-provided data, or we just corrected to the last page
  // and already fetched it.
  const skipNextFetchRef = useRef(initialDataMatches);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Reflect the current page in the `page` query param via the History API,
  // preserving other params and the existing history state. Only ever called
  // from event handlers / effects, so `window` is always available here.
  const syncPageUrl = useCallback(
    (page: number) => {
      if (!syncUrl || typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      if (page <= 1) params.delete(PAGE_PARAM);
      else params.set(PAGE_PARAM, String(page));
      const qs = params.toString();
      const url = qs
        ? `${window.location.pathname}?${qs}`
        : window.location.pathname;
      window.history.replaceState(window.history.state, "", url);
    },
    [syncUrl],
  );

  const loadPage = useCallback(
    async (pageToFetch: number) => {
      const requestId = ++requestIdRef.current;
      setIsLoading(true);
      setHasError(false);

      try {
        const response = await fetchPage(pageToFetch);
        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }

        const { data, paginationInfo: info } = response;
        const totalPages = info?.total_pages ?? 0;

        // Out-of-range request: correct to the last page (#8335). We fetch the
        // last page here (rather than only redirecting) so the correction does
        // not depend on a follow-up render from a URL change.
        if (!data.length && totalPages > 0 && pageToFetch > totalPages) {
          const lastResponse = await fetchPage(totalPages);
          if (!isMountedRef.current || requestId !== requestIdRef.current) {
            return;
          }
          setRows(lastResponse.data);
          setPaginationInfo(lastResponse.paginationInfo);
          setShowLastPageNotice(true);
          setHasLoaded(true);
          setIsLoading(false);
          // The fetch effect below would otherwise refetch this page.
          skipNextFetchRef.current = true;
          setCurrentPage(totalPages);
          syncPageUrl(totalPages);
          return;
        }

        setRows(data);
        setPaginationInfo(info ?? null);
        setHasLoaded(true);
        setIsLoading(false);
      } catch (error) {
        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }
        console.error("Failed to fetch paginated table data", error);
        setHasError(true);
        setHasLoaded(true);
        setIsLoading(false);
      }
    },
    [fetchPage, syncPageUrl],
  );

  // Hold the latest loadPage so the fetch effect can depend only on the page
  // number. Without this, an identity change in loadPage (e.g. fetchPage or
  // syncUrl changing) would retrigger the effect and refetch the same page.
  // The ref is refreshed in an effect so it is never written during render.
  const loadPageRef = useRef(loadPage);
  useEffect(() => {
    loadPageRef.current = loadPage;
  }, [loadPage]);

  // Fetch when the current page changes, unless we're reusing server-provided
  // initial data or just corrected to the last page (already fetched above).
  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }
    void loadPageRef.current(currentPage);
  }, [currentPage]);

  const goToPage = useCallback(
    (page: number) => {
      if (page === currentPage) return;
      setShowLastPageNotice(false);
      setCurrentPage(page);
      syncPageUrl(page);
    },
    [currentPage, syncPageUrl],
  );

  const totalPages = paginationInfo?.total_pages ?? 0;
  const rowKeys = rows.map(getRowKey);
  const tableRows = rows.map(mapRow);
  const loadingText = loadingMessage ?? t("loading");
  const lastPageText = lastPageNoticeMessage ?? t("lastPageNotice");

  if (hasError) {
    return (
      <Alert slim={true} headingLevel="h6" noIcon={true} type="error">
        {errorMessage}
      </Alert>
    );
  }

  if (hasLoaded && !rows.length) {
    return emptyState ?? <p>{t("noResults")}</p>;
  }

  return (
    <div className={clsx(className)} aria-busy={isLoading}>
      {isLoading ? (
        <p className="margin-top-0 margin-bottom-3" role="status">
          {loadingText}
        </p>
      ) : null}

      {showLastPageNotice ? (
        <Alert slim={true} headingLevel="h6" noIcon={true} type="info">
          {lastPageText}
        </Alert>
      ) : null}

      {isLoading && !rows.length ? (
        <LoadingPlaceholder />
      ) : (
        <TableWithResponsiveHeader
          headerContent={headerContent}
          tableRowData={tableRows}
          rowKeys={rowKeys}
        />
      )}

      {totalPages > 1 ? (
        <Pagination
          className={clsx(
            "grants-pagination padding-top-2 border-top-1px border-base",
            { disabled: isLoading },
            paginationClassName,
          )}
          aria-disabled={isLoading}
          pathname={pathname}
          totalPages={totalPages}
          currentPage={currentPage}
          maxSlots={maxSlots}
          onClickNext={() => goToPage(Math.min(currentPage + 1, totalPages))}
          onClickPrevious={() => goToPage(Math.max(currentPage - 1, 1))}
          onClickPageNumber={(_event, page) => goToPage(page)}
        />
      ) : null}
    </div>
  );
}

// Silent visual skeleton shown while the first page loads; the accessible
// loading message is announced separately via the role="status" paragraph.
const LoadingPlaceholder = () => (
  <div className="bg-base-lightest padding-y-3" aria-hidden="true" />
);
