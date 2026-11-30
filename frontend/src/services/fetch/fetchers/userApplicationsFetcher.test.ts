import { MissingAuthError } from "src/errors";
import {
  APPLICATIONS_PAGE_SIZE,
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

  it("requests the given page at the application list page size and returns pagination info", async () => {
    const paginationInfo = {
      order_by: "created_at",
      page_offset: 2,
      page_size: APPLICATIONS_PAGE_SIZE,
      sort_direction: "descending",
      total_pages: 3,
      total_records: 60,
    };
    fetchUserMock.mockReturnValue({
      json: () => ({
        data: [{ fake: "applications" }],
        pagination_info: paginationInfo,
      }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);
    const result = await getApplicationsPage("1", 2);

    expect(result).toEqual({
      applications: [{ fake: "applications" }],
      paginationInfo,
    });
    expect(APPLICATIONS_PAGE_SIZE).toBe(25);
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
});

describe("fetchApplicationsPage", () => {
  afterEach(() => jest.resetAllMocks());

  it("fetches the requested page for the session user", async () => {
    mockGetSession.mockResolvedValue({ token: "faketoken", user_id: "1" });
    fetchUserMock.mockReturnValue({
      json: () => ({ data: [{ fake: "applications" }] }),
    });
    fetchUserWithMethodMock.mockReturnValue(fetchUserMock);
    const result = await fetchApplicationsPage(3);

    expect(result.applications).toEqual([{ fake: "applications" }]);
    expect(fetchUserMock).toHaveBeenCalledWith({
      subPath: "1/applications",
      body: {
        pagination: {
          page_offset: 3,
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

  it("throws MissingAuthError if user token is not present", async () => {
    mockGetSession.mockResolvedValue({});

    await expect(fetchApplicationsPage(1)).rejects.toThrow(MissingAuthError);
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
