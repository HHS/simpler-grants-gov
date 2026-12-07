import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import {
  PaginatedTable,
  PaginatedTableResponse,
  parsePageParam,
} from "src/components/core/PaginatedTable";

const mockPush = jest.fn();
const mockReplace = jest.fn();
let mockSearch = "";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  usePathname: () => "/workspace/applications",
  useSearchParams: () => new URLSearchParams(mockSearch),
}));

type Row = { id: string; name: string };

type Response = PaginatedTableResponse<Row>;
const deferred = () => {
  let resolveFn: (r: Response) => void = () => {};
  const promise = new Promise<Response>((resolve) => {
    resolveFn = resolve;
  });
  return { promise, resolve: resolveFn };
};

const pageOf = (page: number, totalPages = 3): PaginatedTableResponse<Row> => ({
  items: [{ id: `r${page}`, name: `Row on page ${page}` }],
  totalPages,
});

const renderTable = (
  fetchPage: (page: number) => Promise<PaginatedTableResponse<Row>>,
  props = {},
) =>
  render(
    <PaginatedTable<Row>
      fetchPage={fetchPage}
      columnTitles={["Name"]}
      getRowData={(row) => [row.name]}
      getRowKey={(row) => row.id}
      errorMessage="Could not load"
      {...props}
    />,
  );

describe("parsePageParam", () => {
  it.each([
    [null, 1, 1],
    [undefined, 2, 2],
    ["", 1, 1],
    ["4", 1, 4],
    ["0", 1, 1],
    ["-2", 1, 1],
    ["abc", 1, 1],
    ["2.5", 1, 1],
  ])("parses %p with fallback %p as %p", (value, fallback, expected) => {
    expect(parsePageParam(value, fallback)).toBe(expected);
  });
});

describe("PaginatedTable", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearch = "";
  });

  it("shows loading state then the first page", async () => {
    const d = deferred();
    const fetchPage = jest.fn(() => d.promise);
    renderTable(fetchPage);
    expect(screen.getByTestId("paginated-table-loading")).toBeInTheDocument();
    expect(screen.getByTestId("paginated-table")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    d.resolve(pageOf(1));
    expect(await screen.findByText("Row on page 1")).toBeInTheDocument();
    expect(
      screen.queryByTestId("paginated-table-loading"),
    ).not.toBeInTheDocument();
    expect(fetchPage).toHaveBeenCalledWith(1);
  });

  it("starts on the page from the URL", async () => {
    mockSearch = "page=2";
    const fetchPage = jest.fn((p: number) => Promise.resolve(pageOf(p)));
    renderTable(fetchPage);
    expect(await screen.findByText("Row on page 2")).toBeInTheDocument();
    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect(fetchPage).toHaveBeenCalledWith(2);
  });

  it("uses initialPage when the URL has no page", async () => {
    const fetchPage = jest.fn((p: number) => Promise.resolve(pageOf(p)));
    renderTable(fetchPage, { initialPage: 3 });
    expect(await screen.findByText("Row on page 3")).toBeInTheDocument();
  });

  it("falls back to the first page for an invalid page param", async () => {
    mockSearch = "page=banana";
    const fetchPage = jest.fn((p: number) => Promise.resolve(pageOf(p)));
    renderTable(fetchPage);
    expect(await screen.findByText("Row on page 1")).toBeInTheDocument();
  });

  it("keeps other query params when changing pages", async () => {
    mockSearch = "foo=bar&page=1";
    renderTable((p) => Promise.resolve(pageOf(p)));
    await screen.findByText("Row on page 1");
    await userEvent.click(screen.getByRole("button", { name: /next/i }));
    expect(mockPush).toHaveBeenCalledWith(
      "/workspace/applications?foo=bar&page=2",
      { scroll: false },
    );
  });

  it("navigates with previous and page number buttons", async () => {
    mockSearch = "page=2";
    renderTable((p) => Promise.resolve(pageOf(p)));
    await screen.findByText("Row on page 2");
    await userEvent.click(screen.getByRole("button", { name: /previous/i }));
    expect(mockPush).toHaveBeenLastCalledWith(
      "/workspace/applications?page=1",
      { scroll: false },
    );
    await userEvent.click(screen.getByRole("button", { name: /page 3/i }));
    expect(mockPush).toHaveBeenLastCalledWith(
      "/workspace/applications?page=3",
      { scroll: false },
    );
  });

  it("shows a single page of pagination when only one page exists", async () => {
    renderTable((p) => Promise.resolve(pageOf(p, 1)));
    await screen.findByText("Row on page 1");
    expect(screen.getByRole("button", { name: /page 1/i })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /next/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /previous/i }),
    ).not.toBeInTheDocument();
  });

  it("shows arrows and truncation for many pages", async () => {
    mockSearch = "page=5";
    renderTable((p) => Promise.resolve(pageOf(p, 20)));
    await screen.findByText("Row on page 5");
    expect(screen.getByRole("button", { name: /next/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /previous/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /page 20/i }),
    ).toBeInTheDocument();
  });

  it("shows the error message when the fetch fails", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    renderTable(() => Promise.reject(new Error("boom")));
    expect(
      await screen.findByTestId("paginated-table-error"),
    ).toHaveTextContent("Could not load");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    spy.mockRestore();
  });

  it("fetches the last page and fixes the URL when the page is out of range", async () => {
    mockSearch = "page=9";
    const fetchPage = jest.fn((p: number) =>
      Promise.resolve(p > 3 ? { items: [], totalPages: 3 } : pageOf(p, 3)),
    );
    renderTable(fetchPage);
    expect(await screen.findByText("Row on page 3")).toBeInTheDocument();
    expect(fetchPage).toHaveBeenNthCalledWith(1, 9);
    expect(fetchPage).toHaveBeenNthCalledWith(2, 3);
    expect(mockReplace).toHaveBeenCalledWith("/workspace/applications?page=3", {
      scroll: false,
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("shows the empty message when there are no rows", async () => {
    renderTable(() => Promise.resolve({ items: [], totalPages: 0 }), {
      emptyMessage: "Nothing here",
    });
    expect(
      await screen.findByTestId("paginated-table-empty"),
    ).toHaveTextContent("Nothing here");
  });

  it("ignores a stale response when the page changes mid request", async () => {
    mockSearch = "page=1";
    const pending: Record<number, ReturnType<typeof deferred>> = {
      1: deferred(),
      2: deferred(),
    };
    const fetchPage = jest.fn((p: number) => pending[p].promise);
    const { rerender } = renderTable(fetchPage);
    mockSearch = "page=2";
    rerender(
      <PaginatedTable<Row>
        fetchPage={fetchPage}
        columnTitles={["Name"]}
        getRowData={(row) => [row.name]}
        errorMessage="Could not load"
      />,
    );
    await waitFor(() => expect(fetchPage).toHaveBeenCalledWith(2));
    pending[2].resolve(pageOf(2));
    expect(await screen.findByText("Row on page 2")).toBeInTheDocument();
    pending[1].resolve(pageOf(1));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText("Row on page 2")).toBeInTheDocument();
    expect(screen.queryByText("Row on page 1")).not.toBeInTheDocument();
  });

  it("does not navigate while loading", () => {
    mockSearch = "page=1";
    renderTable(() => new Promise(() => {}));
    expect(screen.getByTestId("paginated-table")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("has no basic accessibility issues", async () => {
    const { container } = renderTable((p) => Promise.resolve(pageOf(p)));
    await screen.findByText("Row on page 1");
    const results = await axe(container, {
      rules: { list: { enabled: false }, "svg-img-alt": { enabled: false } },
    });
    expect(results).toHaveNoViolations();
  });
});
