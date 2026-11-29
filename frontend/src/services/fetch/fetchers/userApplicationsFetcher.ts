"server-only";

import { MissingAuthError } from "src/errors";
import { getSession } from "src/services/auth/session";
import { fetchUserWithMethod } from "src/services/fetch/fetchers/fetchers";
import { PaginationInfo } from "src/types/apiResponseTypes";
import { ApplicationDetail } from "src/types/applicationResponseTypes";
import type { PaginatedTablePage } from "src/types/paginatedTable";

const APPLICATION_SORT_ORDER = [
  {
    order_by: "created_at",
    sort_direction: "descending",
  },
];

export const getApplicationsPage = async (
  userId: string,
  page: number,
  pageSize = 25,
): Promise<PaginatedTablePage<ApplicationDetail>> => {
  const body = {
    pagination: {
      page_offset: page,
      page_size: pageSize,
      sort_order: APPLICATION_SORT_ORDER,
    },
  };
  const subPath = `${userId}/applications`;
  const resp = await fetchUserWithMethod("POST")({
    subPath,
    body,
  });
  const json = (await resp.json()) as {
    data: ApplicationDetail[];
    pagination_info?: PaginationInfo;
  };
  const paginationInfo = json.pagination_info;
  if (!paginationInfo) {
    throw new Error("Applications response is missing pagination metadata");
  }

  return {
    data: json.data,
    totalPages: paginationInfo.total_pages,
    totalRecords: paginationInfo.total_records,
  };
};

export const getApplications = async (
  userId: string,
): Promise<ApplicationDetail[]> => {
  const body = {
    pagination: {
      page_offset: 1,
      page_size: 5000,
      sort_order: APPLICATION_SORT_ORDER,
    },
  };
  const subPath = `${userId}/applications`;
  const resp = await fetchUserWithMethod("POST")({
    subPath,
    body,
  });
  const json = (await resp.json()) as { data: [] };
  return json.data;
};

export const fetchApplications = async (): Promise<ApplicationDetail[]> => {
  const session = await getSession();
  if (!session?.token) {
    throw new MissingAuthError("No user token present to fetch applications");
  }
  return getApplications(session.user_id);
};

export const fetchApplicationsPage = async (
  page: number,
  pageSize = 25,
): Promise<PaginatedTablePage<ApplicationDetail>> => {
  const session = await getSession();
  if (!session?.token) {
    throw new MissingAuthError("No user token present to fetch applications");
  }
  return getApplicationsPage(session.user_id, page, pageSize);
};
