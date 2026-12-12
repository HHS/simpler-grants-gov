import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import {
  ForbiddenError,
  MissingAuthError,
  UnauthorizedError,
} from "src/errors";

import { notFound, redirect } from "next/navigation";
import { ReactNode } from "react";

import {
  PaginatedTableLoading,
  PaginatedTableProps,
  ResolvedPaginatedTable,
} from "src/components/core/PaginatedTable";

const mockClient = jest.fn();
jest.mock("src/components/core/PaginatedTableClient", () => ({
  PaginatedTableClient: (props: { children: ReactNode }) => {
    mockClient(props);
    return <section aria-label="Applications">{props.children}</section>;
  },
}));

type Row = { id: string; name: string };
const row: Row = { id: "application-1", name: "Community health" };
const errorMessage = "Unable to load applications. Please try again.";
const makeProps = (): PaginatedTableProps<Row> => ({
  fetchPage: jest
    .fn()
    .mockResolvedValue({ data: [row], totalPages: 2, totalRecords: 26 }),
  headerContent: [{ cellData: "Application" }],
  getRowData: (item) => [
    { cellData: <a href={`/applications/${item.id}`}>{item.name}</a> },
  ],
  getRowKey: (item) => item.id,
  errorMessage,
  emptyState: <p>No applications yet.</p>,
  loadingMessage: "Loading applications…",
  lastPageMessage:
    "The results have changed since this link was created. You’re now viewing the last available page.",
  label: "Applications",
  paginationLabel: "Application pages",
  renderSummary: (total) => <p>{total} applications</p>,
});

beforeEach(() => jest.clearAllMocks());

describe("ResolvedPaginatedTable", () => {
  it("renders mapped rows and the total count rather than the current page count", async () => {
    const props = makeProps();
    props.page = "2";
    const { container } = render(await ResolvedPaginatedTable(props));
    expect(props.fetchPage).toHaveBeenCalledWith(2);
    expect(screen.getByRole("link", { name: row.name })).toHaveAttribute(
      "href",
      "/applications/application-1",
    );
    expect(screen.getByText("26 applications")).toBeVisible();
    expect(mockClient).toHaveBeenLastCalledWith(
      expect.objectContaining({
        currentPage: 2,
        totalPages: 2,
        correctPage: false,
      }),
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows custom empty content in place of a table", async () => {
    const props = makeProps();
    props.fetchPage = jest
      .fn()
      .mockResolvedValue({ data: [], totalPages: 0, totalRecords: 0 });
    render(await ResolvedPaginatedTable(props));
    expect(screen.getByText("No applications yet.")).toBeVisible();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(mockClient).toHaveBeenLastCalledWith(
      expect.objectContaining({ totalPages: 0 }),
    );
  });

  it("keeps one-page pagination enabled", async () => {
    const props = makeProps();
    props.fetchPage = jest
      .fn()
      .mockResolvedValue({ data: [row], totalPages: 1, totalRecords: 1 });
    render(await ResolvedPaginatedTable(props));
    expect(mockClient).toHaveBeenLastCalledWith(
      expect.objectContaining({ currentPage: 1, totalPages: 1 }),
    );
  });

  it("renders the recovered page and required notice, asking the client to correct the URL", async () => {
    const props = makeProps();
    props.page = "99";
    props.fetchPage = jest
      .fn()
      .mockResolvedValueOnce({ data: [], totalPages: 2, totalRecords: 26 })
      .mockResolvedValueOnce({ data: [row], totalPages: 2, totalRecords: 26 });
    const { container } = render(await ResolvedPaginatedTable(props));
    expect(props.fetchPage).toHaveBeenNthCalledWith(2, 2);
    expect(screen.getByText(props.lastPageMessage)).toBeVisible();
    expect(screen.getByRole("link", { name: row.name })).toBeVisible();
    expect(mockClient).toHaveBeenLastCalledWith(
      expect.objectContaining({ currentPage: 2, correctPage: true }),
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows the supplied error without leaking a rejected request", async () => {
    const props = makeProps();
    props.fetchPage = jest
      .fn()
      .mockRejectedValue(new Error("private backend details"));
    const { container } = render(await ResolvedPaginatedTable(props));
    expect(screen.getByRole("alert")).toHaveTextContent(errorMessage);
    expect(
      screen.queryByText("private backend details"),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(mockClient).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("also handles a failed last-page fetch", async () => {
    const props = makeProps();
    props.page = "99";
    props.fetchPage = jest
      .fn()
      .mockResolvedValueOnce({ data: [], totalPages: 2, totalRecords: 26 })
      .mockRejectedValueOnce(new Error("offline"));
    render(await ResolvedPaginatedTable(props));
    expect(screen.getByRole("alert")).toHaveTextContent(errorMessage);
    expect(screen.queryByText(props.lastPageMessage)).not.toBeInTheDocument();
  });

  it.each([
    new UnauthorizedError("Session expired"),
    new MissingAuthError(),
    new ForbiddenError("Forbidden"),
  ])("preserves authentication and permission errors", async (error) => {
    const props = makeProps();
    props.fetchPage = jest.fn().mockRejectedValue(error);
    await expect(ResolvedPaginatedTable(props)).rejects.toBe(error);
  });

  it.each([() => redirect("/login"), () => notFound()])(
    "preserves Next.js navigation signals",
    async (navigate) => {
      const props = makeProps();
      props.fetchPage = () => Promise.resolve().then(navigate);
      await expect(ResolvedPaginatedTable(props)).rejects.toThrow();
    },
  );
});

describe("PaginatedTable loading boundary", () => {
  it("provides an accessible loading announcement", async () => {
    const { container } = render(
      <PaginatedTableLoading message="Loading applications…" />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading applications…",
    );
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
