import "server-only";

import { MissingAuthError } from "src/errors";
import { getSession } from "src/services/auth/session";
import { fetchUserWithMethod } from "src/services/fetch/fetchers/fetchers";
import { ApplicationDetail } from "src/types/applicationResponseTypes";

// Product page size for the application list. Sort stays fixed here.
export const APPLICATIONS_PAGE_SIZE = 25;

export type ApplicationsPage = {
  data: ApplicationDetail[];
  pagination_info: {
    page_offset: number;
    page_size: number;
    total_pages: number;
    total_records: number;
  };
};

type ApplicationsPaginationInfo = ApplicationsPage["pagination_info"];

const emptyPagination = (
  page: number,
  recordCount: number,
): ApplicationsPaginationInfo => ({
  page_offset: page,
  page_size: APPLICATIONS_PAGE_SIZE,
  total_pages: recordCount > 0 ? 1 : 0,
  total_records: recordCount,
});

const readPagination = (
  page: number,
  recordCount: number,
  paginationInfo: Partial<ApplicationsPaginationInfo> | undefined,
): ApplicationsPaginationInfo => {
  if (
    typeof paginationInfo?.total_pages !== "number" ||
    typeof paginationInfo.total_records !== "number"
  ) {
    return emptyPagination(page, recordCount);
  }
  return {
    page_offset: paginationInfo.page_offset ?? page,
    page_size: paginationInfo.page_size ?? APPLICATIONS_PAGE_SIZE,
    total_pages: paginationInfo.total_pages,
    total_records: paginationInfo.total_records,
  };
};

export const getApplicationsPage = async (
  userId: string,
  page = 1,
): Promise<ApplicationsPage> => {
  const resp = await fetchUserWithMethod("POST")({
    subPath: `${userId}/applications`,
    body: {
      pagination: {
        page_offset: page,
        page_size: APPLICATIONS_PAGE_SIZE,
        sort_order: [
          {
            order_by: "created_at",
            sort_direction: "descending",
          },
        ],
      },
    },
  });
  const json = (await resp.json()) as {
    data?: ApplicationDetail[];
    pagination_info?: Partial<ApplicationsPaginationInfo>;
  };
  const data = json.data ?? [];
  return {
    data,
    pagination_info: readPagination(page, data.length, json.pagination_info),
  };
};

export const fetchApplicationsPage = async (
  page = 1,
): Promise<ApplicationsPage> => {
  const session = await getSession();
  if (!session?.token) {
    throw new MissingAuthError("No user token present to fetch applications");
  }
  return getApplicationsPage(session.user_id, page);
};
