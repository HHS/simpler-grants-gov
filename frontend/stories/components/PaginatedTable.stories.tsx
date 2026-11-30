import {
  fakeResponsiveTableHeaders,
  fakeResponsiveTableRows,
} from "src/utils/testing/fixtures";

import { PaginatedTable } from "src/components/core/PaginatedTable";

const meta = {
  title: "Components/PaginatedTable",
  component: PaginatedTable,
  parameters: {
    nextjs: {
      navigation: {
        pathname: "/workspace/applications",
        query: { page: "2" },
      },
    },
  },
  args: {
    headerContent: fakeResponsiveTableHeaders,
    tableRowData: fakeResponsiveTableRows,
    page: 2,
    totalPages: 5,
  },
};
export default meta;

export const Default = {};

export const SinglePage = {
  args: {
    page: 1,
    totalPages: 1,
  },
};

export const ManyPages = {
  args: {
    page: 5,
    totalPages: 20,
  },
};

export const LastPageNotice = {
  args: {
    page: 5,
    totalPages: 5,
    lastPageMessage:
      "The results have changed since this link was created. You’re now viewing the last available page.",
  },
};

export const Loading = {
  args: {
    loading: true,
  },
};

export const Empty = {
  args: {
    tableRowData: [],
    page: 1,
    totalPages: 0,
    emptyContent: <div>No records to display</div>,
  },
};

export const Error = {
  args: {
    errorMessage: <div>We have encountered an error loading the table</div>,
  },
};
