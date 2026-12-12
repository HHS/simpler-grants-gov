import { MissingAuthError } from "src/errors";
import {
  fetchApplications,
  fetchApplicationsPage,
  getApplications,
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

describe("getApplicationsPage", () => {
  afterEach(() => jest.resetAllMocks());

  it("passes page and page size to the API and maps pagination metadata", async () => {
    fetchUserMock.mockReturnValue({
      json: () => ({
        data: [{ fake: "applications" }],
        pagination_info: {
          order_by: "created_at",
          page_offset: 2,
          page_size: 25,
          sort_direction: "descending",
          total_pages: 4,
          total_records: 76,
        },
      }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);

    const result = await getApplicationsPage("1", 2);

    expect(result).toEqual({
      data: [{ fake: "applications" }],
      totalPages: 4,
      totalRecords: 76,
    });
    expect(fetchUserWithMethodMock).toHaveBeenCalledWith("POST");
    expect(fetchUserMock).toHaveBeenCalledWith({
      subPath: "1/applications",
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
  });

  it("rejects a response without pagination metadata", async () => {
    fetchUserMock.mockReturnValue({
      json: () => ({ data: [{ fake: "applications" }] }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);

    await expect(getApplicationsPage("1", 3, 10)).rejects.toThrow(
      "missing pagination metadata",
    );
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

describe("fetchApplicationsPage", () => {
  afterEach(() => jest.resetAllMocks());

  it("requires an authenticated session and returns a page", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken", user_id: "1" });
    fetchUserMock.mockReturnValue({
      json: () => ({
        data: [],
        pagination_info: {
          order_by: "created_at",
          page_offset: 1,
          page_size: 25,
          sort_direction: "descending",
          total_pages: 0,
          total_records: 0,
        },
      }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);

    await expect(fetchApplicationsPage(1)).resolves.toEqual({
      data: [],
      totalPages: 0,
      totalRecords: 0,
    });
  });

  it("throws MissingAuthError if the session has no token", async () => {
    mockGetSession.mockResolvedValue({});

    await expect(fetchApplicationsPage(1)).rejects.toThrow(MissingAuthError);
  });
});
