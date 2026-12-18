import { messages } from "src/i18n/messages/en";
import {
  fakeResponsiveTableHeaders,
  fakeResponsiveTableRows,
} from "src/utils/testing/fixtures";

import { PaginatedTableControls } from "src/components/core/paginatedTable/PaginatedTableControls";
import { PaginatedTableError } from "src/components/core/paginatedTable/PaginatedTableError";
import { TableWithResponsiveHeader } from "src/components/core/TableWithResponsiveHeader";

const meta = {
  title: "Components/PaginatedTable",
  component: PaginatedTableControls,
};

export default meta;

const Table = () => (
  <TableWithResponsiveHeader
    headerContent={fakeResponsiveTableHeaders}
    tableRowData={fakeResponsiveTableRows}
  />
);

// The responsive table as it looked before pagination was added.
export const Before = {
  render: () => <Table />,
};

export const SinglePage = {
  args: {
    page: 1,
    totalPages: 1,
    summary: <span className="font-sans-lg text-bold">1 result</span>,
    children: <Table />,
  },
};

export const MultiplePages = {
  args: {
    page: 2,
    totalPages: 12,
    summary: <span className="font-sans-lg text-bold">280 results</span>,
    children: <Table />,
  },
};

export const Loading = {
  args: {
    page: 2,
    totalPages: 12,
    isLoading: true,
    summary: <span className="font-sans-lg text-bold">280 results</span>,
    children: <Table />,
  },
};

export const LastPage = {
  args: {
    page: 3,
    totalPages: 3,
    syncUrl: true,
    lastPageNotice: messages.PaginatedTable.lastPageNotice,
    summary: <span className="font-sans-lg text-bold">60 results</span>,
    children: <Table />,
  },
};

export const ErrorState = {
  render: () => (
    <PaginatedTableError message="We have encountered an error loading your applications, please try again later." />
  ),
};

export const Empty = {
  render: () => (
    <div className="margin-bottom-15">
      <div className="font-sans-xl text-bold margin-bottom-3">
        You have not started any applications yet.
      </div>
      <div>
        Applications you start or work on will be saved here. Return anytime to
        view, continue, or manage them.
      </div>
    </div>
  ),
};
