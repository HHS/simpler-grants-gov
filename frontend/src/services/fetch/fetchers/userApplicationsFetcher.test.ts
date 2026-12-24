import { MissingAuthError } from "src/errors";
import {
  APPLICATIONS_PAGE_SIZE,
  fetchApplicationsPage,
  getApplicationsPage,
} from "src/services/fetch/fetchers/userApplicationsFetcher";

const fetchUserMock = jest.fn();
const fetchUserWithMethodMock = jest.fn();
const mockGetSession = jest.fn();

jest.mock("src/services/fetch/fetchers/fetchers", () => ({
  fetchUserWithMethod: (type: string) =>
    fetchUserWithMethodMock(type) as unknown,
}));

jest.mock("src/services/auth/session", () => ({
  getSession: (): unknown => mockGetSession(),
}));

const paginationBody = (page: number) => ({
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
});

describe("getApplicationsPage", () => {
  afterEach(() => jest.resetAllMocks());

  it("requests one fixed-sort page and returns the API pagination info", async () => {
    fetchUserMock.mockReturnValue({
      json: () => ({
        data: [{ fake: "applications" }],
        pagination_info: {
          page_offset: 2,
          page_size: APPLICATIONS_PAGE_SIZE,
          total_pages: 3,
          total_records: 60,
          sort_order: [],
        },
      }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);
    const result = await getApplicationsPage("1", 2);

    expect(result).toEqual({
      data: [{ fake: "applications" }],
      pagination_info: {
        page_offset: 2,
        page_size: APPLICATIONS_PAGE_SIZE,
        total_pages: 3,
        total_records: 60,
      },
    });
    expect(fetchUserWithMethodMock).toHaveBeenCalledWith("POST");
    expect(fetchUserMock).toHaveBeenCalledWith({
      subPath: "1/applications",
      body: paginationBody(2),
    });
  });

  it("falls back to a single page when the response has no pagination info", async () => {
    fetchUserMock.mockReturnValue({
      json: () => ({ data: [{ fake: "applications" }] }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);

    await expect(getApplicationsPage("1")).resolves.toEqual({
      data: [{ fake: "applications" }],
      pagination_info: {
        page_offset: 1,
        page_size: APPLICATIONS_PAGE_SIZE,
        total_pages: 1,
        total_records: 1,
      },
    });
  });
});

describe("fetchApplicationsPage", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls fetchApplicationsPage as expected and returns json result", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken", user_id: "1" });
    fetchUserMock.mockReturnValue({
      json: () => ({
        data: [{ fake: "applications" }],
        pagination_info: {
          page_offset: 1,
          page_size: APPLICATIONS_PAGE_SIZE,
          total_pages: 1,
          total_records: 1,
        },
      }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);
    const result = await fetchApplicationsPage();

    expect(result).toEqual({
      data: [{ fake: "applications" }],
      pagination_info: {
        page_offset: 1,
        page_size: APPLICATIONS_PAGE_SIZE,
        total_pages: 1,
        total_records: 1,
      },
    });
    expect(fetchUserWithMethodMock).toHaveBeenCalledWith("POST");
    expect(fetchUserMock).toHaveBeenCalledWith({
      subPath: "1/applications",
      body: paginationBody(1),
    });
  });

  it("throws MissingAuthError if user token is not present", async () => {
    mockGetSession.mockResolvedValue({});
    await expect(fetchApplicationsPage()).rejects.toThrow(MissingAuthError);
  });
});
