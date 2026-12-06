import { fetchApplicationsPaginated } from "src/services/fetch/fetchers/userApplicationsFetcher";
import { ApplicationDetail } from "src/types/applicationResponseTypes";

import { PaginatedTableResponse } from "src/components/core/PaginatedTable";
import { fetchApplicationsPageAction } from "./actions";

jest.mock("src/services/fetch/fetchers/userApplicationsFetcher", () => ({
  fetchApplicationsPaginated: jest.fn(),
}));

const mockedFetchApplicationsPaginated = jest.mocked(
  fetchApplicationsPaginated,
);

describe("fetchApplicationsPageAction", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("returns the applications page requested and passes the page through", async () => {
    const response: PaginatedTableResponse<ApplicationDetail> = {
      data: [],
      paginationInfo: {
        page_offset: 2,
        page_size: 25,
        total_pages: 3,
        total_records: 60,
      },
    };
    mockedFetchApplicationsPaginated.mockResolvedValue(response);

    const result = await fetchApplicationsPageAction(2);

    expect(mockedFetchApplicationsPaginated).toHaveBeenCalledWith(2);
    expect(result).toEqual(response);
  });
});
