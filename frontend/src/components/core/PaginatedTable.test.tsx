import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { ReactNode } from "react";

import { PaginatedTable, PaginatedTableResponse } from "./PaginatedTable";
import { TableCellData } from "./TableWithResponsiveHeader";

// The component reads the current path for its pagination link target; mock
// the one next/navigation hook it uses. Page changes are written to the URL
// through the History API, which the tests below observe via a spy.
jest.mock("next/navigation", () => ({
  usePathname: () => "/test",
}));

interface Row {
  id: string;
  name: string;
}

const makeResponse = (
  rows: Row[],
  page: number,
  totalPages: number,
  totalRecords: number,
): PaginatedTableResponse<Row> => ({
  data: rows,
  paginationInfo: {
    page_offset: page,
    page_size: 25,
    total_pages: totalPages,
    total_records: totalRecords,
  },
});

const headerContent: TableCellData[] = [{ cellData: "Name" }];
const mapRow = (row: Row): TableCellData[] => [{ cellData: row.name }];
const getRowKey = (row: Row) => row.id;

interface RenderTableOptions {
  fetchPage: (page: number) => Promise<PaginatedTableResponse<Row>>;
  initialPage?: number;
  initialData?: PaginatedTableResponse<Row>;
  emptyState?: ReactNode;
}

const renderTable = (options: RenderTableOptions) =>
  render(
    <PaginatedTable<Row>
      headerContent={headerContent}
      mapRow={mapRow}
      getRowKey={getRowKey}
      errorMessage="Something went wrong"
      fetchPage={options.fetchPage}
      initialPage={options.initialPage}
      initialData={options.initialData}
      emptyState={options.emptyState}
    />,
  );

describe("PaginatedTable", () => {
  let replaceStateSpy: jest.SpyInstance;

  beforeEach(() => {
    // No-op the History API so assertions can inspect the URL it was asked to
    // write without jsdom actually navigating.
    replaceStateSpy = jest
      .spyOn(window.history, "replaceState")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    replaceStateSpy.mockRestore();
  });

  it("renders rows from server-provided initialData without fetching", () => {
    const fetchPage = jest.fn();
    renderTable({
      fetchPage,
      initialPage: 1,
      initialData: makeResponse([{ id: "1", name: "Alpha" }], 1, 1, 1),
    });

    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it("fetches the first page on mount when no initialData is provided", async () => {
    const fetchPage = jest
      .fn()
      .mockResolvedValue(makeResponse([{ id: "1", name: "Alpha" }], 1, 1, 1));
    renderTable({ fetchPage });

    expect(await screen.findByText("Alpha")).toBeInTheDocument();
    expect(fetchPage).toHaveBeenCalledWith(1);
  });

  it("shows a loading message, then the rows, while the first page loads", async () => {
    let resolveFetch: (value: PaginatedTableResponse<Row>) => void = () => {};
    const fetchPage = jest.fn().mockImplementation(
      () =>
        new Promise<PaginatedTableResponse<Row>>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    renderTable({ fetchPage });

    // While the fetch is pending, an accessible loading message is announced.
    expect(screen.getByRole("status")).toHaveTextContent("loading");

    resolveFetch(makeResponse([{ id: "1", name: "Alpha" }], 1, 1, 1));
    expect(await screen.findByText("Alpha")).toBeInTheDocument();
  });

  it("fetches the next page and updates the URL when the page changes", async () => {
    const fetchPage = jest.fn().mockImplementation((page: number) => {
      if (page === 1)
        return Promise.resolve(
          makeResponse([{ id: "1", name: "P1" }], 1, 2, 2),
        );
      return Promise.resolve(makeResponse([{ id: "2", name: "P2" }], 2, 2, 2));
    });
    renderTable({
      fetchPage,
      initialPage: 1,
      initialData: makeResponse([{ id: "1", name: "P1" }], 1, 2, 2),
    });

    fireEvent.click(screen.getByRole("button", { name: /next page/i }));

    await waitFor(() => expect(fetchPage).toHaveBeenCalledWith(2));
    await waitFor(() =>
      expect(replaceStateSpy).toHaveBeenCalledWith(
        null,
        "",
        expect.stringContaining("page=2"),
      ),
    );
    expect(await screen.findByText("P2")).toBeInTheDocument();
  });

  it("corrects an out-of-range page to the last page (#8335)", async () => {
    const fetchPage = jest.fn().mockImplementation((page: number) => {
      if (page === 5) return Promise.resolve(makeResponse([], 5, 3, 75)); // out of range
      return Promise.resolve(
        makeResponse([{ id: "75", name: "Last" }], 3, 3, 75),
      );
    });

    // The server passed page 5 (e.g. from a stale ?page=5 deep link).
    renderTable({ fetchPage, initialPage: 5 });

    // Falls back to the last available page...
    await waitFor(() => expect(fetchPage).toHaveBeenCalledWith(3));
    expect(await screen.findByText("Last")).toBeInTheDocument();
    // ...tells the user, and fixes the URL.
    expect(screen.getByText("lastPageNotice")).toBeInTheDocument();
    await waitFor(() =>
      expect(replaceStateSpy).toHaveBeenCalledWith(
        null,
        "",
        expect.stringContaining("page=3"),
      ),
    );
  });

  it("renders an error alert when fetching fails", async () => {
    const fetchPage = jest.fn().mockRejectedValue(new Error("boom"));
    renderTable({ fetchPage });

    expect(await screen.findByText("Something went wrong")).toBeInTheDocument();
  });

  it("renders the empty state when there are no records", async () => {
    const fetchPage = jest.fn().mockResolvedValue(makeResponse([], 1, 0, 0));
    renderTable({
      fetchPage,
      emptyState: <div data-testid="empty-state">Nothing here</div>,
    });

    expect(await screen.findByTestId("empty-state")).toBeInTheDocument();
  });

  it("renders pagination controls only when there is more than one page", () => {
    const fetchPage = jest.fn();
    const { unmount } = renderTable({
      fetchPage,
      initialPage: 1,
      initialData: makeResponse([{ id: "1", name: "P1" }], 1, 3, 75),
    });
    expect(
      screen.getByRole("navigation", { name: /pagination/i }),
    ).toBeInTheDocument();
    unmount();

    renderTable({
      fetchPage,
      initialPage: 1,
      initialData: makeResponse([{ id: "1", name: "P1" }], 1, 1, 1),
    });
    expect(
      screen.queryByRole("navigation", { name: /pagination/i }),
    ).not.toBeInTheDocument();
  });
});
