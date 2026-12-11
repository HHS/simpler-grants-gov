"server-only";

import { MissingAuthError } from "src/errors";
import { getSession } from "src/services/auth/session";
import { fetchUserWithMethod } from "src/services/fetch/fetchers/fetchers";
import { ApplicationDetail } from "src/types/applicationResponseTypes";

import {
  PaginatedTablePaginationInfo,
  PaginatedTableResponse,
} from "src/components/core/PaginatedTable";

export const APPLICATIONS_PAGE_SIZE = 25;

export const getApplications = async (
  userId: string,
): Promise<ApplicationDetail[]> => {
  const body = {
    pagination: {
      page_offset: 1,
      page_size: 5000,
      sort_order: [
        {
          order_by: "created_at",
          sort_direction: "descending",
        },
      ],
    },
  };
  const subPath = `${userId}/applications`;
  const resp = await fetchUserWithMethod("POST")({
    subPath,
    body,
  });
  const json = (await resp.json()) as { data: ApplicationDetail[] };
  return json.data;
};

export const fetchApplications = async (): Promise<ApplicationDetail[]> => {
  const session = await getSession();
  if (!session?.token) {
    throw new MissingAuthError("No user token present to fetch applications");
  }
  return getApplications(session.user_id);
};

export const getApplicationsPaginated = async (
  userId: string,
  pageOffset = 1,
  pageSize = APPLICATIONS_PAGE_SIZE,
): Promise<PaginatedTableResponse<ApplicationDetail>> => {
  const normalizedPage =
    Number.isInteger(pageOffset) && pageOffset >= 1 ? pageOffset : 1;
  const body = {
    pagination: {
      page_offset: normalizedPage,
      page_size: pageSize,
      sort_order: [
        {
          order_by: "created_at",
          sort_direction: "descending",
        },
      ],
    },
  };
  const subPath = `${userId}/applications`;
  const resp = await fetchUserWithMethod("POST")({
    subPath,
    body,
  });
  const json = (await resp.json()) as {
    data: ApplicationDetail[];
    pagination_info?: PaginatedTablePaginationInfo;
  };
  const data = json.data ?? [];
  const paginationInfo: PaginatedTablePaginationInfo = json.pagination_info ?? {
    page_offset: normalizedPage,
    page_size: pageSize,
    total_pages: data.length > 0 ? 1 : 0,
    total_records: data.length,
  };
  return {
    data,
    paginationInfo,
  };
};

export const fetchApplicationsPaginated = async (
  pageOffset = 1,
  pageSize = APPLICATIONS_PAGE_SIZE,
): Promise<PaginatedTableResponse<ApplicationDetail>> => {
  const session = await getSession();
  if (!session?.token) {
    throw new MissingAuthError("No user token present to fetch applications");
  }
  return getApplicationsPaginated(session.user_id, pageOffset, pageSize);
};
