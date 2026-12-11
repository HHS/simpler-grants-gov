import { MissingAuthError } from "src/errors";
import {
  APPLICATIONS_PAGE_SIZE,
  fetchApplications,
  fetchApplicationsPaginated,
  getApplications,
  getApplicationsPaginated,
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

describe("getApplications", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls fetchUserWithMethod as expected and returns json result", async () => {
    fetchUserMock.mockReturnValue({
      json: () => ({ data: [{ fake: "applications" }] }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);
    const result = await getApplications("1");

    expect(result).toEqual([{ fake: "applications" }]);
    expect(fetchUserWithMethodMock).toHaveBeenCalledWith("POST");
    expect(fetchUserMock).toHaveBeenCalledWith({
      subPath: "1/applications",
      body: {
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
      },
    });
  });
});

describe("fetchApplications", () => {
  afterEach(() => jest.resetAllMocks());

  it("calls fetchApplications as expected and returns json result", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken", user_id: "1" });
    fetchUserMock.mockReturnValue({
      json: () => ({ data: [{ fake: "applications" }] }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);
    const result = await fetchApplications();

    expect(result).toEqual([{ fake: "applications" }]);
    expect(fetchUserWithMethodMock).toHaveBeenCalledWith("POST");
    expect(fetchUserMock).toHaveBeenCalledWith({
      subPath: "1/applications",
      body: {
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
      },
    });
  });

  it("throws MissingAuthError if user token is not present", async () => {
    mockGetSession.mockResolvedValue({});

    await expect(fetchApplications()).rejects.toThrow(MissingAuthError);
  });
});

describe("getApplicationsPaginated and fetchApplicationsPaginated", () => {
  afterEach(() => jest.resetAllMocks());

  it("requests the requested page_offset and 25-row page_size and returns paginationInfo", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken", user_id: "u-1" });
    fetchUserMock.mockReturnValue({
      json: () => ({
        data: [{ application_id: "app-26" }],
        pagination_info: {
          page_offset: 2,
          page_size: APPLICATIONS_PAGE_SIZE,
          total_pages: 3,
          total_records: 60,
        },
      }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);

    const result = await fetchApplicationsPaginated(2);

    expect(fetchUserMock).toHaveBeenCalledWith({
      subPath: "u-1/applications",
      body: {
        pagination: {
          page_offset: 2,
          page_size: 25,
          sort_order: [
            {
              order_by: "created_at",
              sort_direction: "descending",
            },
          ],
        },
      },
    });
    expect(result).toEqual({
      data: [{ application_id: "app-26" }],
      paginationInfo: {
        page_offset: 2,
        page_size: 25,
        total_pages: 3,
        total_records: 60,
      },
    });
  });

  it("falls back cleanly when pagination_info is absent or data is empty", async () => {
    fetchUserMock.mockReturnValueOnce({
      json: () => ({
        data: [{ application_id: "app-1" }],
      }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);

    const result = await getApplicationsPaginated("u-2");
    expect(result.paginationInfo).toEqual({
      page_offset: 1,
      page_size: 25,
      total_pages: 1,
      total_records: 1,
    });

    fetchUserMock.mockReturnValueOnce({
      json: () => ({}),
    });
    const emptyResult = await getApplicationsPaginated("u-2", 0);
    expect(emptyResult).toEqual({
      data: [],
      paginationInfo: {
        page_offset: 1,
        page_size: 25,
        total_pages: 0,
        total_records: 0,
      },
    });
  });

  it("uses default page 1 and pageSize 25 on fetchApplicationsPaginated()", async () => {
    mockGetSession.mockResolvedValue({
      token: "faketoken",
      user_id: "u-default",
    });
    fetchUserMock.mockReturnValue({
      json: () => ({
        data: [],
        pagination_info: {
          page_offset: 1,
          page_size: 25,
          total_pages: 0,
          total_records: 0,
        },
      }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);

    const result = await fetchApplicationsPaginated();
    expect(result.paginationInfo.page_offset).toBe(1);
    expect(fetchUserMock).toHaveBeenCalledWith(
      expect.objectContaining({
        subPath: "u-default/applications",
      }),
    );
  });

  it("throws MissingAuthError when session token is missing", async () => {
    mockGetSession.mockResolvedValue({});
    await expect(fetchApplicationsPaginated(1)).rejects.toThrow(
      MissingAuthError,
    );
  });
});
