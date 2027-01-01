import { messages } from "src/i18n/messages/en";

import {
  buildPageUrl,
  fetchPageWithLastPageFallback,
  pageParamNeedsUrlSync,
  parsePageParam,
  replacePageInLocation,
} from "src/components/core/paginatedTable/paginatedTableUtils";

const page = (
  data: string[],
  totalPages: number,
  totalRecords = data.length,
) => ({
  data,
  pagination_info: {
    page_offset: 1,
    page_size: 25,
    total_pages: totalPages,
    total_records: totalRecords,
  },
});

describe("parsePageParam", () => {
  it.each([
    [undefined, 1],
    [null, 1],
    ["", 1],
    ["1", 1],
    ["4", 4],
    [["3", "9"], 3],
    ["0", 1],
    ["-2", 1],
    ["1.5", 1],
    ["abc", 1],
    ["2abc", 1],
    [" 8 ", 8],
  ])("parses %j as page %s", (raw, expected) => {
    expect(parsePageParam(raw)).toBe(expected);
  });
});

describe("pageParamNeedsUrlSync", () => {
  it("leaves a missing param alone", () => {
    expect(pageParamNeedsUrlSync(undefined, 1)).toBe(false);
    expect(pageParamNeedsUrlSync("", 1)).toBe(false);
  });

  it("rewrites values that are not the page being shown", () => {
    expect(pageParamNeedsUrlSync("99", 3)).toBe(true);
    expect(pageParamNeedsUrlSync("abc", 1)).toBe(true);
    expect(pageParamNeedsUrlSync("2", 2)).toBe(false);
  });
});

describe("buildPageUrl", () => {
  it("sets the page and keeps other params", () => {
    expect(buildPageUrl("/workspace/applications", "status=draft", 2)).toBe(
      "/workspace/applications?status=draft&page=2",
    );
  });

  it("replaces an existing page", () => {
    expect(
      buildPageUrl("/workspace/applications", new URLSearchParams("page=4"), 1),
    ).toBe("/workspace/applications?page=1");
  });
});

describe("replacePageInLocation", () => {
  it("keeps the path, including a locale prefix, and the other params", () => {
    expect(
      replacePageInLocation(
        "https://simpler.grants.gov/es/workspace/applications?page=99&tab=open",
        3,
      ),
    ).toBe("/es/workspace/applications?page=3&tab=open");
  });
});

describe("fetchPageWithLastPageFallback", () => {
  it("returns the requested page when it has rows", async () => {
    const fetchPage = jest.fn().mockResolvedValue(page(["a"], 1));

    await expect(fetchPageWithLastPageFallback(fetchPage, 1)).resolves.toEqual({
      page: page(["a"], 1),
      pageNumber: 1,
    });
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it("loads the last page once when the request is past the end", async () => {
    const fetchPage = jest
      .fn()
      .mockResolvedValueOnce(page([], 3, 60))
      .mockResolvedValueOnce(page(["last"], 3, 60));

    await expect(fetchPageWithLastPageFallback(fetchPage, 99)).resolves.toEqual(
      {
        page: page(["last"], 3, 60),
        pageNumber: 3,
        correctedFrom: 99,
      },
    );
    expect(fetchPage).toHaveBeenNthCalledWith(1, 99);
    expect(fetchPage).toHaveBeenNthCalledWith(2, 3);
  });

  it("does not fetch again when the data set is empty", async () => {
    const fetchPage = jest.fn().mockResolvedValue(page([], 0, 0));

    await expect(fetchPageWithLastPageFallback(fetchPage, 4)).resolves.toEqual({
      page: page([], 0, 0),
      pageNumber: 4,
    });
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it("does not loop when the last page is also empty", async () => {
    const fetchPage = jest.fn().mockResolvedValue(page([], 2, 1));

    const resolved = await fetchPageWithLastPageFallback(fetchPage, 8);

    expect(resolved.correctedFrom).toBe(8);
    expect(resolved.pageNumber).toBe(2);
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });
});

describe("PaginatedTable copy", () => {
  it("uses the required last-page sentence, including the apostrophe", () => {
    expect(messages.PaginatedTable.lastPageNotice).toBe(
      "The results have changed since this link was created. You\u2019re now viewing the last available page.",
    );
  });
});
