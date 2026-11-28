"server-only";

import { MissingAuthError } from "src/errors";
import { getSession } from "src/services/auth/session";
import { fetchUserWithMethod } from "src/services/fetch/fetchers/fetchers";
import { ApplicationDetail } from "src/types/applicationResponseTypes";

export const APPLICATIONS_PAGE_SIZE = 25;

export type PaginatedApplications = {
  applications: ApplicationDetail[];
  totalPages: number;
  totalRecords: number;
};

export const getApplications = async (
  userId: string,
  page = 1,
): Promise<PaginatedApplications> => {
  const body = {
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
  };
  const subPath = `${userId}/applications`;
  const resp = await fetchUserWithMethod("POST")({
    subPath,
    body,
  });
  const json = (await resp.json()) as {
    data: ApplicationDetail[];
    pagination_info?: { total_pages: number; total_records: number };
  };
  return {
    applications: json.data,
    totalPages: json.pagination_info?.total_pages ?? 1,
    totalRecords: json.pagination_info?.total_records ?? json.data.length,
  };
};

export const fetchApplications = async (
  page = 1,
): Promise<PaginatedApplications> => {
  const session = await getSession();
  if (!session?.token) {
    throw new MissingAuthError("No user token present to fetch applications");
  }
  return getApplications(session.user_id, page);
};
