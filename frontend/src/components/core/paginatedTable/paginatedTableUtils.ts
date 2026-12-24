import {
  PaginatedTableFetcher,
  PaginatedTablePage,
} from "src/components/core/paginatedTable/paginatedTableTypes";

// One paginated table per page: Next keeps this page index in a single query param.
export const PAGINATED_TABLE_PAGE_PARAM = "page";

// USWDS shows previous/next arrows once the page count no longer fits in this many slots.
export const PAGINATED_TABLE_MAX_SLOTS = 7;

// Missing, blank, non-numeric, fractional, and non-positive values are page 1.
export const parsePageParam = (
  rawPage: string | string[] | null | undefined,
): number => {
  const value = Array.isArray(rawPage) ? rawPage[0] : rawPage;
  if (!value) {
    return 1;
  }
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
};

export const rawPageParam = (
  rawPage: string | string[] | null | undefined,
): string | undefined => {
  const value = Array.isArray(rawPage) ? rawPage[0] : rawPage;
  return value || undefined;
};

// True when the address bar should be rewritten to the page actually shown.
// A missing param is already "page 1" and is left alone.
export const pageParamNeedsUrlSync = (
  rawPage: string | string[] | null | undefined,
  resolvedPage: number,
): boolean => {
  const value = rawPageParam(rawPage);
  if (!value) {
    return false;
  }
  return value !== String(resolvedPage);
};

export const buildPageUrl = (
  pathname: string,
  currentSearchParams:
    string | URLSearchParams | { toString(): string } | null | undefined,
  page: number,
): string => {
  const params = new URLSearchParams(currentSearchParams?.toString() ?? "");
  params.set(PAGINATED_TABLE_PAGE_PARAM, String(page));
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
};

// Keeps the current path (including a locale prefix) and replaces only the page param.
export const replacePageInLocation = (href: string, page: number): string => {
  const url = new URL(href, "http://localhost");
  url.searchParams.set(PAGINATED_TABLE_PAGE_PARAM, String(page));
  return `${url.pathname}${url.search}`;
};

export type ResolvedPaginatedPage<T> = {
  page: PaginatedTablePage<T>;
  pageNumber: number;
  // Present when `requestedPage` was past the end of the data set.
  correctedFrom?: number;
};

// The API returns an empty list (and a real total_pages) when the requested
// page is past the end. Load the last page once. Do not retry again if that
// page is also empty, or a shrinking data set could loop.
export const fetchPageWithLastPageFallback = async <T>(
  fetchPage: PaginatedTableFetcher<T>,
  requestedPage: number,
): Promise<ResolvedPaginatedPage<T>> => {
  const page = await fetchPage(requestedPage);
  const totalPages = page.pagination_info?.total_pages ?? 0;

  if (page.data.length === 0 && totalPages > 0 && requestedPage > totalPages) {
    const lastPage = await fetchPage(totalPages);
    return {
      page: lastPage,
      pageNumber: totalPages,
      correctedFrom: requestedPage,
    };
  }

  return { page, pageNumber: requestedPage };
};
