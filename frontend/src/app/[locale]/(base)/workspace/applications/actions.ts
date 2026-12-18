"use server";

import { fetchApplicationsPaginated } from "src/services/fetch/fetchers/userApplicationsFetcher";
import { ApplicationDetail } from "src/types/applicationResponseTypes";

import type { PaginatedTableResponse } from "src/components/core/PaginatedTable";

/**
 * Server action used by the applications PaginatedTable to fetch a single
 * page on demand. Server actions are the App Router's sanctioned way for a
 * client component to trigger server-side data fetching; the fetcher itself
 * stays server-only and session-aware.
 */
export async function fetchApplicationsPageAction(
  page: number,
): Promise<PaginatedTableResponse<ApplicationDetail>> {
  return fetchApplicationsPaginated(page);
}
