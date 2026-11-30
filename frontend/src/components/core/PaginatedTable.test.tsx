import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import {
  isPageOutOfRange,
  LAST_PAGE_MESSAGE,
  PaginatedTable,
  resolvePageNumber,
} from "src/components/core/PaginatedTable";
import { TableCellData } from "src/components/core/TableWithResponsiveHeader";

const mockPush = jest.fn();
let mockSearchParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: (url: string, options?: { scroll: boolean }): void => {
      mockPush(url, options);
    },
  }),
  usePathname: () => "/workspace/applications",
  useSearchParams: () => mockSearchParams,
}));

const headerContent: TableCellData[] = [
  { cellData: "Name" },
  { cellData: "Status" },
];

const tableRowData: TableCellData[][] = [
  [{ cellData: "first row" }, { cellData: "Draft" }],
  [{ cellData: "second row" }, { cellData: "Submitted" }],
];

describe("resolvePageNumber", () => {
  it("defaults to page 1 when the param is missing", () => {
    expect(resolvePageNumber(undefined)).toBe(1);
    expect(resolvePageNumber(null)).toBe(1);
    expect(resolvePageNumber("")).toBe(1);
  });

  it("respects a valid page param", () => {
    expect(resolvePageNumber("3")).toBe(3);
    expect(resolvePageNumber(["4", "5"])).toBe(4);
  });

  it("falls back to page 1 for invalid values", () => {
    expect(resolvePageNumber("0")).toBe(1);
    expect(resolvePageNumber("-2")).toBe(1);
    expect(resolvePageNumber("2.5")).toBe(1);
    expect(resolvePageNumber("abc")).toBe(1);
  });
});

describe("PaginatedTable", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });

  it("renders the table rows and pagination", () => {
    render(
      <PaginatedTable
        headerContent={headerContent}
        tableRowData={tableRowData}
        page={1}
        totalPages={5}
      />,
    );

    expect(screen.getByText("first row")).toBeInTheDocument();
    expect(screen.getByText("second row")).toBeInTheDocument();
    expect(screen.getByRole("navigation")).toBeInTheDocument();
  });

  it("passes accessibility scan", async () => {
    const { container } = render(
      <PaginatedTable
        headerContent={headerContent}
        tableRowData={tableRowData}
        page={1}
        totalPages={5}
      />,
    );

    const results = await axe(container, {
      rules: {
        // Disable specific rules that are known to fail due to third-party components
        list: { enabled: false },
        "svg-img-alt": { enabled: false },
      },
    });
    expect(results).toHaveNoViolations();
  });

  it("displays the pagination UI when there is only one page", () => {
    render(
      <PaginatedTable
        headerContent={headerContent}
        tableRowData={tableRowData}
        page={1}
        totalPages={1}
      />,
    );

    expect(screen.getByRole("navigation")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Last page, page 1" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Next page" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Previous page" }),
    ).not.toBeInTheDocument();
  });

  it("does not display pagination when there are no pages", () => {
    render(
      <PaginatedTable
        headerContent={headerContent}
        tableRowData={[]}
        page={1}
        totalPages={0}
      />,
    );

    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("shows previous and next arrows when there are many pages", () => {
    render(
      <PaginatedTable
        headerContent={headerContent}
        tableRowData={tableRowData}
        page={5}
        totalPages={20}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Previous page" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Next page" }),
    ).toBeInTheDocument();
  });

  it("updates the page search param when a page number is clicked", async () => {
    const user = userEvent.setup();
    render(
      <PaginatedTable
        headerContent={headerContent}
        tableRowData={tableRowData}
        page={1}
        totalPages={5}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Page 3" }));

    expect(mockPush).toHaveBeenCalledWith("/workspace/applications?page=3", {
      scroll: false,
    });
  });

  it("updates the page search param when next and previous are clicked", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <PaginatedTable
        headerContent={headerContent}
        tableRowData={tableRowData}
        page={3}
        totalPages={5}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(mockPush).toHaveBeenCalledWith("/workspace/applications?page=4", {
      scroll: false,
    });

    // the new page of data arrives, clearing the loading state
    rerender(
      <PaginatedTable
        headerContent={headerContent}
        tableRowData={tableRowData}
        page={4}
        totalPages={5}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Previous page" }));
    expect(mockPush).toHaveBeenCalledWith("/workspace/applications?page=3", {
      scroll: false,
    });
  });

  it("preserves other search params when updating the page", async () => {
    mockSearchParams = new URLSearchParams("foo=bar&page=1");
    const user = userEvent.setup();
    render(
      <PaginatedTable
        headerContent={headerContent}
        tableRowData={tableRowData}
        page={1}
        totalPages={5}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Page 2" }));

    expect(mockPush).toHaveBeenCalledWith(
      "/workspace/applications?foo=bar&page=2",
      { scroll: false },
    );
  });

  it("renders the error message in place of the table", () => {
    render(
      <PaginatedTable
        headerContent={headerContent}
        tableRowData={tableRowData}
        page={1}
        totalPages={5}
        errorMessage={<div>Something went wrong loading the table</div>}
      />,
    );

    expect(
      screen.getByText("Something went wrong loading the table"),
    ).toBeInTheDocument();
    expect(screen.queryByText("first row")).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  describe("last page support", () => {
    it("detects when a page is past the end of the data", () => {
      expect(isPageOutOfRange(6, 5)).toBe(true);
      expect(isPageOutOfRange(100, 5)).toBe(true);
      expect(isPageOutOfRange(5, 5)).toBe(false);
      expect(isPageOutOfRange(1, 5)).toBe(false);
      // no pages reported yet means the range cannot be judged out of range
      expect(isPageOutOfRange(2, 0)).toBe(false);
    });

    it("shows the last page notice when a message is provided", () => {
      render(
        <PaginatedTable
          headerContent={headerContent}
          tableRowData={tableRowData}
          page={5}
          totalPages={5}
          lastPageMessage={LAST_PAGE_MESSAGE}
        />,
      );

      expect(screen.getByText(LAST_PAGE_MESSAGE)).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Last page, page 5" }),
      ).toHaveAttribute("aria-current", "page");
    });

    it("does not show a last page notice by default", () => {
      render(
        <PaginatedTable
          headerContent={headerContent}
          tableRowData={tableRowData}
          page={5}
          totalPages={5}
        />,
      );

      expect(screen.queryByText(LAST_PAGE_MESSAGE)).not.toBeInTheDocument();
    });
  });

  describe("loading states", () => {
    it("shows a loading indicator and disables pagination while loading", async () => {
      const user = userEvent.setup();
      render(
        <PaginatedTable
          headerContent={headerContent}
          tableRowData={tableRowData}
          page={1}
          totalPages={5}
          loading={true}
        />,
      );

      expect(screen.getByText("Loading the table...")).toBeInTheDocument();
      expect(screen.getByRole("progressbar")).toBeInTheDocument();
      expect(screen.getByRole("navigation")).toHaveAttribute(
        "aria-disabled",
        "true",
      );

      // page controls are disabled while loading, so clicking does not navigate
      await user.click(screen.getByRole("button", { name: "Page 3" }));
      expect(mockPush).not.toHaveBeenCalled();
    });

    it("shows the loading state after a page is clicked until the new page arrives", async () => {
      const user = userEvent.setup();
      const { rerender } = render(
        <PaginatedTable
          headerContent={headerContent}
          tableRowData={tableRowData}
          page={1}
          totalPages={5}
        />,
      );

      expect(
        screen.queryByText("Loading the table..."),
      ).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Next page" }));
      expect(mockPush).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Loading the table...")).toBeInTheDocument();

      // once the parent renders the requested page, the loading state clears
      rerender(
        <PaginatedTable
          headerContent={headerContent}
          tableRowData={tableRowData}
          page={2}
          totalPages={5}
        />,
      );
      expect(
        screen.queryByText("Loading the table..."),
      ).not.toBeInTheDocument();
    });

    it("renders a custom loading indicator when one is provided", () => {
      render(
        <PaginatedTable
          headerContent={headerContent}
          tableRowData={tableRowData}
          page={1}
          totalPages={5}
          loading={true}
          loadingContent={<div>Fetching more rows</div>}
        />,
      );

      expect(screen.getByText("Fetching more rows")).toBeInTheDocument();
      expect(
        screen.queryByText("Loading the table..."),
      ).not.toBeInTheDocument();
    });
  });

  it("renders custom empty content when there are no rows", () => {
    render(
      <PaginatedTable
        headerContent={headerContent}
        tableRowData={[]}
        page={1}
        totalPages={0}
        emptyContent={<div>Nothing to see here</div>}
      />,
    );

    expect(screen.getByText("Nothing to see here")).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});
