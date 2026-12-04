"use client";

import clsx from "clsx";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useTransition,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Pagination } from "@trussworks/react-uswds";

import Spinner from "src/components/core/Spinner";

export type PaginatedTableClientProps = {
  children: ReactNode;
  currentPage: number;
  totalPages: number;
  correctPage?: boolean;
  requestedPage?: number;
  label: string;
  paginationLabel: string;
  loadingMessage: string;
};

const MAX_PAGINATION_SLOTS = 7;

const pageUrl = (
  pathname: string,
  serializedSearchParams: string,
  page: number,
  hash: string,
) => {
  const params = new URLSearchParams(serializedSearchParams);
  params.set("page", String(page));
  const query = params.toString();

  return `${pathname}${query ? `?${query}` : ""}${hash}`;
};

const sameSearchParams = (left: string, right: string) =>
  new URLSearchParams(left).toString() ===
  new URLSearchParams(right).toString();

export function PaginatedTableClient({
  children,
  currentPage,
  totalPages,
  correctPage = false,
  requestedPage,
  label,
  paginationLabel,
  loadingMessage,
}: PaginatedTableClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const tableRegionRef = useRef<HTMLDivElement>(null);
  const requestedNavigationRef = useRef<number | null>(null);
  const previousPageRef = useRef(currentPage);
  const previousRequestedPageRef = useRef(requestedPage);
  const previousTotalPagesRef = useRef(totalPages);
  const didCommitRef = useRef(false);
  const pageArrivalRef = useRef(false);

  const serializedSearchParams = searchParams?.toString() ?? "";

  useEffect(() => {
    const pageChanged =
      didCommitRef.current &&
      (previousPageRef.current !== currentPage ||
        previousRequestedPageRef.current !== requestedPage ||
        previousTotalPagesRef.current !== totalPages);

    if (pageChanged) {
      pageArrivalRef.current = true;
    }

    // A response can legitimately render the same page after the dataset
    // shrinks (for example, page 2 is corrected to page 1). Clear the click
    // guard from the response, even when currentPage did not change.
    if (requestedNavigationRef.current === requestedPage) {
      requestedNavigationRef.current = null;
    }

    previousPageRef.current = currentPage;
    previousRequestedPageRef.current = requestedPage;
    previousTotalPagesRef.current = totalPages;
    didCommitRef.current = true;
  }, [currentPage, requestedPage, totalPages]);

  useEffect(() => {
    if (!pageArrivalRef.current || isPending) return;

    pageArrivalRef.current = false;
    const tableRegion = tableRegionRef.current;
    if (!tableRegion) return;

    tableRegion.focus({ preventScroll: true });
    tableRegion.scrollIntoView?.({ block: "start" });
  }, [currentPage, isPending, requestedPage, totalPages]);

  useEffect(() => {
    if (!correctPage || isPending || requestedNavigationRef.current !== null) {
      return;
    }

    // The response may have been rendered for an older URL while the user
    // navigated again. Only repair the URL when the browser is still on the
    // same route and query that produced this response.
    if (
      typeof window === "undefined" ||
      window.location.pathname !== pathname
    ) {
      return;
    }

    if (
      !sameSearchParams(window.location.search.slice(1), serializedSearchParams)
    ) {
      return;
    }

    const responsePage = requestedPage ?? currentPage;
    const currentUrlParams = new URLSearchParams(window.location.search);
    if (currentUrlParams.get("page") !== String(responsePage)) return;

    const correctedUrl = pageUrl(
      pathname,
      serializedSearchParams,
      currentPage,
      window.location.hash,
    );

    // Let Next's native-history wrapper preserve its internal router state.
    // Passing the current __NA state bypasses that wrapper's update path.
    window.history.replaceState(null, "", correctedUrl);
  }, [
    correctPage,
    currentPage,
    isPending,
    pathname,
    requestedPage,
    serializedSearchParams,
  ]);

  useEffect(() => {
    if (!isPending && requestedNavigationRef.current !== null) {
      const requestedNavigation = requestedNavigationRef.current;
      const currentUrlPage =
        typeof window === "undefined"
          ? null
          : new URLSearchParams(window.location.search).get("page");

      // Keep the guard through a completed transition when the URL already
      // points at the requested page. The server response will clear it when
      // currentPage changes; a failed/mock navigation can be retried.
      if (currentUrlPage !== String(requestedNavigation)) {
        requestedNavigationRef.current = null;
      }
    }
  }, [isPending, currentPage]);

  const handlePageClick = useCallback(
    (page: number, event?: MouseEvent<HTMLButtonElement>) => {
      event?.preventDefault();

      if (
        isPending ||
        requestedNavigationRef.current !== null ||
        totalPages <= 0 ||
        !Number.isSafeInteger(page) ||
        page < 1 ||
        page > totalPages ||
        page === currentPage
      ) {
        return;
      }

      const hash = typeof window === "undefined" ? "" : window.location.hash;
      const nextUrl = pageUrl(pathname, serializedSearchParams, page, hash);
      requestedNavigationRef.current = page;

      startTransition(() => {
        router.push(nextUrl, { scroll: false });
      });
    },
    [
      currentPage,
      isPending,
      pathname,
      router,
      serializedSearchParams,
      startTransition,
      totalPages,
    ],
  );

  const showPagination = Number.isSafeInteger(totalPages) && totalPages > 0;

  return (
    <>
      <div aria-live="polite" className="usa-sr-only" role="status">
        {isPending ? loadingMessage : ""}
      </div>

      <div
        ref={tableRegionRef}
        aria-busy={isPending}
        aria-label={label}
        className="seg-scroll-margin-top--header"
        inert={isPending}
        role="region"
        tabIndex={-1}
      >
        {children}
      </div>

      <div className="minh-5" aria-hidden={!isPending}>
        {isPending && (
          <div className="display-flex flex-align-center padding-y-2">
            <span
              aria-hidden="true"
              data-testid="paginated-table-loading-indicator"
            >
              <Spinner className="margin-right-2" />
            </span>
            <span>{loadingMessage}</span>
          </div>
        )}
      </div>

      {showPagination && (
        <fieldset className="border-0 margin-0 padding-0" disabled={isPending}>
          <legend className="usa-sr-only">{paginationLabel}</legend>
          <Pagination
            aria-label={paginationLabel}
            aria-disabled={isPending}
            className={clsx(
              "grants-pagination padding-top-2 border-top-1px border-base tablet-lg:padding-top-0 tablet-lg:border-top-0",
              { disabled: isPending },
            )}
            currentPage={currentPage}
            maxSlots={MAX_PAGINATION_SLOTS}
            onClickNext={() => handlePageClick(currentPage + 1)}
            onClickPageNumber={(event, page) => handlePageClick(page, event)}
            onClickPrevious={() => handlePageClick(currentPage - 1)}
            pathname={pathname}
            totalPages={totalPages}
          />
        </fieldset>
      )}
    </>
  );
}

export default PaginatedTableClient;
