import {
  PaginatedTable,
  PaginatedTableResponse,
} from "src/components/core/PaginatedTable";
import { TableCellData } from "src/components/core/TableWithResponsiveHeader";

/**
 * Storybook story for the general-use PaginatedTable component.
 *
 * The data is modeled on the /workspace/applications use case (the issue's
 * proof-of-concept) so the controls and states can be exercised without a
 * backend. Page size is small (5) to keep the pagination controls visible.
 */

interface DemoApplication {
  id: string;
  name: string;
  status: string;
  organization: string;
  opportunity: string;
}

const PAGE_SIZE = 5;
const TOTAL_PAGES = 3;

const allRows: DemoApplication[] = Array.from(
  { length: TOTAL_PAGES * PAGE_SIZE },
  (_, i) => ({
    id: `application-${i + 1}`,
    name: `Research grant application ${i + 1}`,
    status: i % 2 === 0 ? "Draft" : "Submitted",
    organization: i % 3 === 0 ? "Individual" : `Organization ${(i % 5) + 1}`,
    opportunity: `Opportunity ${(i % 7) + 1}`,
  }),
);

const headerContent: TableCellData[] = [
  { cellData: "Application name" },
  { cellData: "Status" },
  { cellData: "Organization" },
  { cellData: "Opportunity" },
];

const mapRow = (row: DemoApplication): TableCellData[] => [
  { cellData: row.name },
  { cellData: row.status },
  { cellData: row.organization },
  { cellData: row.opportunity },
];

const getRowKey = (row: DemoApplication) => row.id;

const errorMessage = "Something went wrong loading applications.";

const fetchDemoPage = (
  page: number,
): Promise<PaginatedTableResponse<DemoApplication>> => {
  const start = (page - 1) * PAGE_SIZE;
  return Promise.resolve({
    data: allRows.slice(start, start + PAGE_SIZE),
    paginationInfo: {
      page_offset: page,
      page_size: PAGE_SIZE,
      total_pages: TOTAL_PAGES,
      total_records: allRows.length,
    },
  });
};

const initialData: PaginatedTableResponse<DemoApplication> = {
  data: allRows.slice(0, PAGE_SIZE),
  paginationInfo: {
    page_offset: 1,
    page_size: PAGE_SIZE,
    total_pages: TOTAL_PAGES,
    total_records: allRows.length,
  },
};

interface DemoTableProps {
  initialPage?: number;
  initialData?: PaginatedTableResponse<DemoApplication>;
}

const DemoTable = ({ initialPage, initialData: data }: DemoTableProps) => (
  <PaginatedTable<DemoApplication>
    headerContent={headerContent}
    mapRow={mapRow}
    getRowKey={getRowKey}
    errorMessage={errorMessage}
    fetchPage={fetchDemoPage}
    initialPage={initialPage}
    initialData={data}
  />
);

const meta = {
  title: "Components/Core/PaginatedTable",
  component: DemoTable,
  args: {
    initialPage: 1,
    initialData,
  },
};

export default meta;

/** Page 1 of 3 with pagination controls — the default experience. */
export const Default = {};

/**
 * A single page of results: the pagination controls are hidden because there
 * is nothing to page through.
 */
export const SinglePage = {
  args: {
    initialPage: 1,
    initialData: {
      data: allRows.slice(0, 3),
      paginationInfo: {
        page_offset: 1,
        page_size: PAGE_SIZE,
        total_pages: 1,
        total_records: 3,
      },
    },
  },
};
