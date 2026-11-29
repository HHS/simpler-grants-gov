import { PaginatedTablePage } from "src/types/paginatedTable";

/** Read Next's page search parameter without accepting fractions or unsafe integers. */
export const getTablePage = (value?: string | string[]): number => {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^[1-9]\d*$/.test(raw)) return 1;
  const page = Number(raw);
  return Number.isSafeInteger(page) ? page : 1;
};

const validatePage = <T>(result: PaginatedTablePage<T>) => {
  if (
    !Number.isSafeInteger(result.totalPages) ||
    result.totalPages < 0 ||
    !Number.isSafeInteger(result.totalRecords) ||
    result.totalRecords < 0 ||
    (result.totalPages === 0 && result.data.length > 0)
  ) {
    throw new Error("Invalid paginated table response");
  }
};

/** At most two requests: the requested page, then the last page if necessary. */
export const loadTablePage = async <T>(
  fetchPage: (page: number) => Promise<PaginatedTablePage<T>>,
  requestedPage: number,
) => {
  let page = requestedPage;
  let result = await fetchPage(page);
  validatePage(result);
  const wasPastLastPage = result.totalPages > 0 && page > result.totalPages;

  if (wasPastLastPage) {
    page = result.totalPages;
    result = await fetchPage(page);
    validatePage(result);
    // Do not loop indefinitely if records keep disappearing between requests.
    if (result.totalPages > 0 && page > result.totalPages) {
      throw new Error("Paginated table changed during last-page recovery");
    }
  }

  if (result.totalPages === 0) page = 1;

  return {
    ...result,
    page,
    correctPage: page !== requestedPage,
    showLastPageMessage: wasPastLastPage && result.totalPages > 0,
  };
};
