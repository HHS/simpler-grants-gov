"use client";

import { useSearchParams } from "next/navigation";

import {
  PaginatedTable,
  PaginatedTablePage,
} from "src/components/core/PaginatedTable";
import { TableWithResponsiveHeader } from "src/components/core/TableWithResponsiveHeader";

type ExampleRow = {
  name: string;
  status: string;
};

const headerContent = [{ cellData: "Name" }, { cellData: "Status" }];

const getRowData = (row: ExampleRow) => [
  { cellData: row.name },
  { cellData: row.status },
];

const getRowKey = (row: ExampleRow) => row.name;

const rowsForPage = (page: number): ExampleRow[] => [
  { name: `Example row ${page}-1`, status: "Open" },
  { name: `Example row ${page}-2`, status: "Closed" },
  { name: `Example row ${page}-3`, status: "Open" },
];

// Simulates an API that reports the total number of pages and, like the
// real APIs, returns no rows for a page past the end of the data.
const fakeFetchPage =
  (totalPages: number, delayMs = 400) =>
  (page: number): Promise<PaginatedTablePage<ExampleRow>> =>
    new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          data: page <= totalPages ? rowsForPage(page) : [],
          totalPages,
        });
      }, delayMs);
    });

const errorMessage = "There was an error loading the table. Please try again.";

/**
 * Demo surface for the general use PaginatedTable component (bounty #8011).
 * Pick a state with the `demo` query parameter: default, single, loading,
 * error, empty, lastpage, or before (plain table without pagination).
 * The page number is read from the `page` query parameter, as in production.
 */
export default function PaginatedTableDemo() {
  const searchParams = useSearchParams();
  const demo = searchParams.get("demo") ?? "default";

  if (demo === "before") {
    return (
      <TableWithResponsiveHeader
        headerContent={headerContent}
        tableRowData={rowsForPage(1).map(getRowData)}
      />
    );
  }

  if (demo === "single") {
    return (
      <PaginatedTable
        fetchPage={fakeFetchPage(1)}
        headerContent={headerContent}
        getRowData={getRowData}
        getRowKey={getRowKey}
        errorMessage={errorMessage}
      />
    );
  }

  if (demo === "loading") {
    return (
      <PaginatedTable
        fetchPage={() => new Promise<PaginatedTablePage<ExampleRow>>(() => {})}
        headerContent={headerContent}
        getRowData={getRowData}
        getRowKey={getRowKey}
        errorMessage={errorMessage}
      />
    );
  }

  if (demo === "error") {
    return (
      <PaginatedTable
        fetchPage={() => Promise.reject(new Error("simulated API failure"))}
        headerContent={headerContent}
        getRowData={getRowData}
        getRowKey={getRowKey}
        errorMessage={errorMessage}
      />
    );
  }

  if (demo === "empty") {
    return (
      <PaginatedTable
        fetchPage={fakeFetchPage(0)}
        headerContent={headerContent}
        getRowData={getRowData}
        getRowKey={getRowKey}
        errorMessage={errorMessage}
        emptyContent={<p>There are no example rows to display.</p>}
      />
    );
  }

  if (demo === "lastpage") {
    return (
      <PaginatedTable
        fetchPage={fakeFetchPage(3)}
        headerContent={headerContent}
        getRowData={getRowData}
        getRowKey={getRowKey}
        errorMessage={errorMessage}
        initialPage={9}
      />
    );
  }

  return (
    <PaginatedTable
      fetchPage={fakeFetchPage(5)}
      headerContent={headerContent}
      getRowData={getRowData}
      getRowKey={getRowKey}
      errorMessage={errorMessage}
    />
  );
}
