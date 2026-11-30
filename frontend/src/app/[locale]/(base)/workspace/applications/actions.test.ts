import { fetchApplicationsPageAction } from "src/app/[locale]/(base)/workspace/applications/actions";
import { ApplicationDetail } from "src/types/applicationResponseTypes";

import { PaginatedTableResponse } from "src/components/core/PaginatedTable";

const mockFetchApplicationsPaginated = jest.fn();

jest.mock("src/services/fetch/fetchers/userApplicationsFetcher", () => ({
  fetchApplicationsPaginated: (page: number) =>
    mockFetchApplicationsPaginated(page) as Promise<
      PaginatedTableResponse<ApplicationDetail>
    >,
}));

describe("fetchApplicationsPageAction", () => {
  afterEach(() => jest.resetAllMocks());

  it("delegates page fetching to fetchApplicationsPaginated", async () => {
    const mockResp: PaginatedTableResponse<ApplicationDetail> = {
      data: [],
      paginationInfo: {
        page_offset: 2,
        page_size: 25,
        total_pages: 3,
        total_records: 60,
      },
    };
    mockFetchApplicationsPaginated.mockResolvedValue(mockResp);

    const res = await fetchApplicationsPageAction(2);
    expect(mockFetchApplicationsPaginated).toHaveBeenCalledWith(2);
    expect(res).toEqual(mockResp);
  });
});
