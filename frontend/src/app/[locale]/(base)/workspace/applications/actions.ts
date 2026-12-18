"use server";

import { fetchApplicationsPaginated } from "src/services/fetch/fetchers/userApplicationsFetcher";
import { ApplicationDetail } from "src/types/applicationResponseTypes";

import { PaginatedTableResponse } from "src/components/core/PaginatedTable";

export async function fetchApplicationsPageAction(
  page: number,
): Promise<PaginatedTableResponse<ApplicationDetail>> {
  return fetchApplicationsPaginated(page);
}
