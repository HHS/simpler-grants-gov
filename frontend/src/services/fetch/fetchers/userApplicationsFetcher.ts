"server-only";

import { MissingAuthError } from "src/errors";
import { getSession } from "src/services/auth/session";
import { fetchUserWithMethod } from "src/services/fetch/fetchers/fetchers";
import { ApplicationDetail } from "src/types/applicationResponseTypes";

import type {
  PaginatedTablePaginationInfo,
  PaginatedTableResponse,
} from "src/components/core/PaginatedTable";

/** Default rows per page for the paginated applications table. */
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

/**
 * Fetches a single 1-indexed page of the user's applications, newest first,
 * along with the pagination metadata needed to drive a PaginatedTable.
 *
 * The backend `/users/{id}/applications` endpoint already accepts
 * `page_offset`/`page_size` and returns `pagination_info`; this maps that
 * response onto the table's `PaginatedTableResponse` contract.
 */
export const fetchApplicationsPaginated = async (
  page: number,
  pageSize: number = APPLICATIONS_PAGE_SIZE,
): Promise<PaginatedTableResponse<ApplicationDetail>> => {
  const session = await getSession();
  if (!session?.token) {
    throw new MissingAuthError("No user token present to fetch applications");
  }

  const body = {
    pagination: {
      page_offset: page,
      page_size: pageSize,
      sort_order: [
        {
          order_by: "created_at",
          sort_direction: "descending",
        },
      ],
    },
  };

  const subPath = `${session.user_id}/applications`;
  const resp = await fetchUserWithMethod("POST")({
    subPath,
    body,
  });

  if (!resp.ok) {
    throw new Error(
      `Failed to fetch applications page ${page}: ${resp.status} ${resp.statusText}`,
    );
  }

  const json = (await resp.json()) as {
    data: ApplicationDetail[];
    pagination_info: PaginatedTablePaginationInfo;
  };

  return {
    data: json.data,
    paginationInfo: {
      page_offset: json.pagination_info.page_offset,
      page_size: json.pagination_info.page_size,
      total_pages: json.pagination_info.total_pages,
      total_records: json.pagination_info.total_records,
    },
  };
};
