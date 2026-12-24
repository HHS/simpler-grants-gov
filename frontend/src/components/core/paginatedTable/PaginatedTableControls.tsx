"use client";

import clsx from "clsx";

import { useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ReactNode, useEffect, useRef, useState } from "react";
import { Alert, AlertText, Pagination } from "@trussworks/react-uswds";

import {
  buildPageUrl,
  PAGINATED_TABLE_MAX_SLOTS,
  replacePageInLocation,
} from "src/components/core/paginatedTable/paginatedTableUtils";
import Spinner from "src/components/core/Spinner";

export type PaginatedTableControlsProps = {
  page: number;
  totalPages: number;
  // Rewrite the visible URL to `page` without another fetch, so a last-page
  // notice is not cleared by a second render. router.replace would refetch.
  syncUrl?: boolean;
  // Storybook and tests can show the loading treatment without a navigation.
  isLoading?: boolean;
  summary?: ReactNode;
  lastPageNotice?: ReactNode;
  children: ReactNode;
};

export const PaginatedTableControls = ({
  page,
  totalPages,
  syncUrl = false,
  isLoading = false,
  summary,
  lastPageNotice,
  children,
}: PaginatedTableControlsProps) => {
  const t = useTranslations("PaginatedTable");
  const router = useRouter();
  const pathname = usePathname() || "";
  const searchParams = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);
  const userNavigated = useRef(false);
  const [pendingPage, setPendingPage] = useState<number | null>(null);
  const [trackedPage, setTrackedPage] = useState(page);
  if (page !== trackedPage) {
    setTrackedPage(page);
    setPendingPage(null);
  }
  const loading = isLoading || pendingPage !== null;

  useEffect(() => {
    inFlight.current = false;
    if (!userNavigated.current) {
      return;
    }
    userNavigated.current = false;
    const container = containerRef.current;
    if (!container) {
      return;
    }
    // focus() does not scroll when any part of a tall table is already visible.
    container.focus({ preventScroll: true });
    container.scrollIntoView?.({ block: "start" });
  }, [page]);

  useEffect(() => {
    if (!syncUrl) {
      return;
    }
    const nextUrl = replacePageInLocation(window.location.href, page);
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== nextUrl) {
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, [syncUrl, page]);

  const goToPage = (targetPage: number) => {
    if (
      loading ||
      inFlight.current ||
      targetPage === page ||
      targetPage < 1 ||
      targetPage > totalPages
    ) {
      return;
    }
    inFlight.current = true;
    userNavigated.current = true;
    setPendingPage(targetPage);
    router.push(buildPageUrl(pathname, searchParams, targetPage), {
      scroll: false,
    });
  };

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      role="region"
      aria-label={t("regionLabel")}
      aria-busy={loading}
      className="paginated-table seg-scroll-margin-top--header"
      data-testid="paginated-table"
    >
      {lastPageNotice ? (
        <Alert
          type="info"
          slim
          className="margin-bottom-2"
          data-testid="paginated-table-last-page-notice"
        >
          <AlertText>{lastPageNotice}</AlertText>
        </Alert>
      ) : null}
      {summary}
      {loading ? (
        <div
          className="paginated-table__loading display-flex flex-align-center margin-bottom-2"
          role="status"
          data-testid="paginated-table-loading"
        >
          <span aria-hidden="true" className="display-flex margin-right-1">
            <Spinner />
          </span>
          <span>{t("loading")}</span>
        </div>
      ) : null}
      <div
        className={clsx({ "paginated-table__content--loading": loading })}
        inert={loading ? true : undefined}
        data-testid="paginated-table-content"
      >
        {children}
      </div>
      {totalPages > 0 ? (
        <div
          className="display-flex flex-justify-center tablet:flex-justify-end margin-top-3"
          inert={loading ? true : undefined}
          data-testid="paginated-table-pagination"
        >
          <Pagination
            className={clsx("grants-pagination", { disabled: loading })}
            pathname={pathname}
            totalPages={totalPages}
            currentPage={page}
            maxSlots={PAGINATED_TABLE_MAX_SLOTS}
            onClickNext={() => goToPage(page + 1)}
            onClickPrevious={() => goToPage(page - 1)}
            onClickPageNumber={(event, pageNumber) => {
              event.preventDefault();
              goToPage(pageNumber);
            }}
          />
        </div>
      ) : null}
    </div>
  );
};
