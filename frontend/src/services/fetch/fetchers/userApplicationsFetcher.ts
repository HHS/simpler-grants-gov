"server-only";

import { MissingAuthError } from "src/errors";
import { getSession } from "src/services/auth/session";
import { fetchUserWithMethod } from "src/services/fetch/fetchers/fetchers";
import { PaginationInfo } from "src/types/apiResponseTypes";
import { ApplicationDetail } from "src/types/applicationResponseTypes";

// the application list view shows at most 25 applications per page (#6832)
export const APPLICATIONS_PAGE_SIZE = 25;

export type ApplicationsPage = {
  applications: ApplicationDetail[];
  paginationInfo?: PaginationInfo;
};

const applicationsSortOrder = [
  {
    order_by: "created_at",
    sort_direction: "descending",
  },
];

export const getApplicationsPage = async (
  userId: string,
  page: number,
  pageSize: number = APPLICATIONS_PAGE_SIZE,
): Promise<ApplicationsPage> => {
  const body = {
    pagination: {
      page_offset: page,
      page_size: pageSize,
      sort_order: applicationsSortOrder,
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
  return { applications: json.data, paginationInfo: json.pagination_info };
};

export const getApplications = async (
  userId: string,
): Promise<ApplicationDetail[]> => {
  const { applications } = await getApplicationsPage(userId, 1, 5000);
  return applications;
};

const getSessionUserId = async (): Promise<string> => {
  const session = await getSession();
  if (!session?.token) {
    throw new MissingAuthError("No user token present to fetch applications");
  }
  return session.user_id;
};

export const fetchApplications = async (): Promise<ApplicationDetail[]> => {
  return getApplications(await getSessionUserId());
};

export const fetchApplicationsPage = async (
  page: number,
): Promise<ApplicationsPage> => {
  return getApplicationsPage(await getSessionUserId(), page);
};
