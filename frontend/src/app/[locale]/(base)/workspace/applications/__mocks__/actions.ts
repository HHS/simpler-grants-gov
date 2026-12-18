import { ApplicationDetail } from "src/types/applicationResponseTypes";
import { fn } from "storybook/test";

import { PaginatedTableResponse } from "src/components/core/PaginatedTable";

// Storybook-only mock of the applications server action, registered with
// `sb.mock` in .storybook/preview.tsx so stories never load the server-side
// session and API fetcher chain. Stories set page data with `mocked(...)`.
export const fetchApplicationsPageAction = fn(
  (page: number): Promise<PaginatedTableResponse<ApplicationDetail>> =>
    Promise.resolve({
      data: [],
      paginationInfo: {
        page_offset: page,
        page_size: 25,
        total_pages: 0,
        total_records: 0,
      },
    }),
);
