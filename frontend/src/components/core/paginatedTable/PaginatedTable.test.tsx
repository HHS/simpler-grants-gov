import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { MissingAuthError, UnauthorizedError } from "src/errors";
import { messages } from "src/i18n/messages/en";

import { PaginatedTable } from "src/components/core/paginatedTable/PaginatedTable";
import { PaginatedTablePage } from "src/components/core/paginatedTable/paginatedTableTypes";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => "/example",
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("next-intl/server", () => ({
  getTranslations: (namespace: string) => {
    const catalog = messages[namespace as keyof typeof messages] as Record<
      string,
      string
    >;
    return (key: string) => catalog[key] ?? key;
  },
}));

jest.mock("src/services/logger/simplerLogger", () => ({
  logger: { error: jest.fn() },
}));

type Row = { id: string; name: string };

const result = (
  data: Row[],
  totalPages: number,
  totalRecords = data.length,
): PaginatedTablePage<Row> => ({
  data,
  pagination_info: {
    page_offset: 1,
    page_size: 2,
    total_pages: totalPages,
    total_records: totalRecords,
  },
});

const renderTable = async (
  fetchPage: (page: number) => Promise<PaginatedTablePage<Row>>,
  props: { page?: number; pageParam?: string } = {},
) => {
  const ui = await PaginatedTable({
    fetchPage,
    page: props.page ?? 1,
    pageParam: props.pageParam,
    headerContent: [{ cellData: "Name" }],
    mapRowData: (row) => [{ cellData: row.name }],
    getRowKey: (row) => row.id,
    errorMessage: "Could not load the table.",
    emptyState: <p>Nothing here.</p>,
    renderSummary: (info) => <p>{`${info.total_records} rows`}</p>,
  });
  return render(ui);
};

describe("PaginatedTable", () => {
  it("renders the requested page, a summary, and pagination", async () => {
    const fetchPage = jest
      .fn()
      .mockResolvedValue(result([{ id: "1", name: "Alpha" }], 1, 1));

    const { container } = await renderTable(fetchPage);

    expect(fetchPage).toHaveBeenCalledWith(1);
    expect(screen.getByText("Alpha")).toBeVisible();
    expect(screen.getByText("1 rows")).toBeVisible();
    expect(
      screen.getByRole("navigation", { name: /pagination/i }),
    ).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows the caller's empty state when there are no records", async () => {
    const fetchPage = jest.fn().mockResolvedValue(result([], 0, 0));

    await renderTable(fetchPage);

    expect(screen.getByText("Nothing here.")).toBeVisible();
    expect(
      screen.queryByRole("navigation", { name: /pagination/i }),
    ).not.toBeInTheDocument();
  });

  it("replaces the table with the caller's error message", async () => {
    const fetchPage = jest.fn().mockRejectedValue(new Error("down"));
    const { container } = await renderTable(fetchPage);

    expect(screen.getByTestId("paginated-table-error")).toHaveTextContent(
      "Could not load the table.",
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it.each([
    ["unauthorized", new UnauthorizedError("No active session")],
    ["missing auth", new MissingAuthError()],
  ])("lets %s errors reach the page", async (_label, authError) => {
    const fetchPage = jest.fn().mockRejectedValue(authError);

    await expect(renderTable(fetchPage)).rejects.toThrow(authError);
  });

  it("shows the last available page and the required notice", async () => {
    const fetchPage = jest
      .fn()
      .mockResolvedValueOnce(result([], 2, 3))
      .mockResolvedValueOnce(
        result(
          [
            { id: "2", name: "Second" },
            { id: "3", name: "Third" },
          ],
          2,
          3,
        ),
      );

    await renderTable(fetchPage, { page: 9, pageParam: "9" });

    expect(fetchPage).toHaveBeenNthCalledWith(1, 9);
    expect(fetchPage).toHaveBeenNthCalledWith(2, 2);
    expect(screen.getByText("Third")).toBeVisible();
    expect(
      screen.getByText(messages.PaginatedTable.lastPageNotice),
    ).toBeVisible();
    expect(screen.getByText("3 rows")).toBeVisible();
  });

  it("passes an accessibility scan on the error state", async () => {
    const fetchPage = jest.fn().mockRejectedValue(new Error("down"));
    const { container } = await renderTable(fetchPage);
    expect(await axe(container)).toHaveNoViolations();
  });
});
