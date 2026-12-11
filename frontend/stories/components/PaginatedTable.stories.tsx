import { PaginatedTable } from "src/components/core/PaginatedTable";

type Row = { id: string; name: string; status: string };

const makeFetcher =
  (totalPages: number, delayMs = 300) =>
  async (page: number) => {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return {
      totalPages,
      items: Array.from({ length: 5 }, (_, i) => ({
        id: `${page}-${i}`,
        name: `Application ${(page - 1) * 5 + i + 1}`,
        status: i % 2 ? "Submitted" : "Draft",
      })),
    };
  };

const baseArgs = {
  columnTitles: ["Name", "Status"],
  getRowData: (row: Row) => [row.name, row.status],
  getRowKey: (row: Row) => row.id,
  errorMessage: "Unable to load applications.",
};

const meta = {
  title: "Components/PaginatedTable",
  component: PaginatedTable<Row>,
  args: baseArgs,
};
export default meta;

export const SinglePage = { args: { fetchPage: makeFetcher(1) } };
export const MultiplePages = { args: { fetchPage: makeFetcher(4) } };
export const ManyPages = { args: { fetchPage: makeFetcher(25) } };
export const Loading = {
  args: { fetchPage: () => new Promise<never>(() => {}) },
};
export const FetchError = {
  args: { fetchPage: () => Promise.reject(new Error("failed")) },
};
