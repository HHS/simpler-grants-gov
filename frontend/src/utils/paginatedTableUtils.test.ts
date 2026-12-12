import { getTablePage, loadTablePage } from "src/utils/paginatedTableUtils";

describe("getTablePage", () => {
  it.each([
    undefined,
    "",
    "0",
    "-1",
    "2.5",
    "abc",
    "Infinity",
    "1e2",
    "9007199254740992",
  ])("uses page one for invalid input %s", (input) =>
    expect(getTablePage(input)).toBe(1),
  );

  it("reads positive pages and the first repeated query parameter", () => {
    expect(getTablePage("27")).toBe(27);
    expect(getTablePage(["3", "8"])).toBe(3);
    expect(getTablePage([])).toBe(1);
  });
});

describe("loadTablePage", () => {
  const page = (totalPages = 4, data = ["row"], totalRecords = 80) => ({
    data,
    totalPages,
    totalRecords,
  });

  it("fetches the requested page once, retaining totals", async () => {
    const fetchPage = jest.fn().mockResolvedValue(page());
    await expect(loadTablePage(fetchPage, 3)).resolves.toEqual({
      ...page(),
      page: 3,
      correctPage: false,
      showLastPageMessage: false,
    });
    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect(fetchPage).toHaveBeenCalledWith(3);
  });

  it("refetches an outdated bookmark at the last page and uses its new totals", async () => {
    const fetchPage = jest
      .fn()
      .mockResolvedValueOnce(page(3, [], 56))
      .mockResolvedValueOnce(page(3, ["last row"], 55));
    await expect(loadTablePage(fetchPage, 99)).resolves.toEqual({
      ...page(3, ["last row"], 55),
      page: 3,
      correctPage: true,
      showLastPageMessage: true,
    });
    expect(fetchPage.mock.calls).toEqual([[99], [3]]);
  });

  it("does not refetch an empty dataset at page zero", async () => {
    const fetchPage = jest.fn().mockResolvedValue(page(0, [], 0));
    await expect(loadTablePage(fetchPage, 99)).resolves.toEqual({
      ...page(0, [], 0),
      page: 1,
      correctPage: true,
      showLastPageMessage: false,
    });
    expect(fetchPage.mock.calls).toEqual([[99]]);
  });

  it("handles a dataset becoming empty during recovery", async () => {
    const fetchPage = jest
      .fn()
      .mockResolvedValueOnce(page(3, [], 55))
      .mockResolvedValueOnce(page(0, [], 0));
    await expect(loadTablePage(fetchPage, 99)).resolves.toMatchObject({
      data: [],
      page: 1,
      totalPages: 0,
      showLastPageMessage: false,
    });
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it("stops after two requests if the last page keeps shrinking", async () => {
    const fetchPage = jest
      .fn()
      .mockResolvedValueOnce(page(3, [], 55))
      .mockResolvedValueOnce(page(2, [], 30));
    await expect(loadTablePage(fetchPage, 99)).rejects.toThrow(
      "changed during last-page recovery",
    );
    expect(fetchPage.mock.calls).toEqual([[99], [3]]);
  });

  it("propagates errors on both the initial and recovery requests", async () => {
    const error = new Error("Network failure");
    await expect(
      loadTablePage(jest.fn().mockRejectedValue(error), 1),
    ).rejects.toBe(error);
    const fetchPage = jest
      .fn()
      .mockResolvedValueOnce(page(3, []))
      .mockRejectedValueOnce(error);
    await expect(loadTablePage(fetchPage, 99)).rejects.toBe(error);
  });

  it.each([
    page(-1),
    page(1.5),
    page(Infinity),
    page(2, [], -1),
    page(2, [], NaN),
    page(0),
  ])("rejects invalid API pagination metadata", async (result) => {
    await expect(
      loadTablePage(jest.fn().mockResolvedValue(result), 1),
    ).rejects.toThrow("Invalid paginated table response");
  });
});
