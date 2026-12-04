import type { Decorator, Meta, StoryObj } from "@storybook/nextjs-vite";

import {
  AppRouterContext,
  LayoutRouterContext,
  type AppRouterInstance,
} from "next/dist/shared/lib/app-router-context.shared-runtime";
import {
  PathnameContext,
  SearchParamsContext,
} from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import type { ContextType, ReactNode } from "react";
import { Alert, GridContainer } from "@trussworks/react-uswds";

import { PaginatedTableClient } from "src/components/core/PaginatedTableClient";
import { PaginatedTableLoading } from "src/components/core/PaginatedTableLoading";
import {
  TableCellData,
  TableWithResponsiveHeader,
} from "src/components/core/TableWithResponsiveHeader";

const headers: TableCellData[] = [
  { cellData: "Opportunity" },
  { cellData: "Agency" },
  { cellData: "Status" },
];

const lastPageMessage =
  "The results have changed since this link was created. You’re now viewing the last available page.";

const rows: TableCellData[][] = [
  [
    { cellData: "Community health planning" },
    { cellData: "Health Resources and Services Administration" },
    { cellData: "Open" },
  ],
  [
    { cellData: "Rural workforce development" },
    { cellData: "Department of Labor" },
    { cellData: "Closing soon" },
  ],
  [
    { cellData: "Small business innovation" },
    { cellData: "Small Business Administration" },
    { cellData: "Open" },
  ],
];

const ResponsiveTable = ({
  rowData = rows,
}: {
  rowData?: TableCellData[][];
}) => (
  <TableWithResponsiveHeader
    headerContent={headers}
    tableRowData={rowData}
    rowKeys={rowData.map((_, index) => `opportunity-${index}`)}
  />
);

const StatePanel = ({
  children,
  role = "status",
}: {
  children: ReactNode;
  role?: "alert" | "status";
}) => (
  <div className="padding-y-4" role={role}>
    {children}
  </div>
);

// Storybook 10.5's Next 16 decorator provides an older route-tree shape. Keep
// the adapter local to stories so the production router remains untouched.
const storyRouter: AppRouterInstance = {
  back: () => undefined,
  bfcacheId: "storybook",
  forward: () => undefined,
  prefetch: () => undefined,
  push: () => undefined,
  refresh: () => undefined,
  replace: () => undefined,
};

const storyLayoutRouterContext = {
  parentRenderTree: { data: { bfcacheId: 0 } },
} as unknown as ContextType<typeof LayoutRouterContext>;

const withStorybookLayoutRouterContext: Decorator = (Story) => (
  <AppRouterContext.Provider value={storyRouter}>
    <PathnameContext.Provider value="/en/example">
      <SearchParamsContext.Provider value={new URLSearchParams()}>
        <LayoutRouterContext.Provider value={storyLayoutRouterContext}>
          <Story />
        </LayoutRouterContext.Provider>
      </SearchParamsContext.Provider>
    </PathnameContext.Provider>
  </AppRouterContext.Provider>
);

const meta = {
  title: "Core Components/PaginatedTable",
  component: PaginatedTableClient,
  parameters: {
    layout: "padded",
    nextjs: {
      appDirectory: false,
      router: {
        push: () => undefined,
      },
      navigation: {
        pathname: "/en/example",
        query: {},
      },
    },
  },
  decorators: [withStorybookLayoutRouterContext],
  argTypes: {
    currentPage: { control: { type: "number", min: 1 } },
    totalPages: { control: { type: "number", min: 1 } },
    correctPage: { control: "boolean" },
  },
} satisfies Meta<typeof PaginatedTableClient>;

export default meta;

type Story = StoryObj<typeof meta>;

const sharedArgs = {
  children: <ResponsiveTable />,
  currentPage: 1,
  totalPages: 1,
  label: "Opportunity results",
  paginationLabel: "Opportunity results pages",
  loadingMessage: "Loading opportunity results",
};

/** The existing responsive primitive, before the pagination shell is applied. */
export const BeforeResponsiveTable: Story = {
  args: sharedArgs,
  render: () => (
    <GridContainer>
      <h2 className="font-sans-xl margin-top-0">Before: responsive table</h2>
      <ResponsiveTable />
    </GridContainer>
  ),
};

export const FirstPage: Story = {
  args: sharedArgs,
};

export const ManyPages: Story = {
  args: {
    ...sharedArgs,
    currentPage: 2,
    totalPages: 20,
  },
};

export const CorrectedLastPage: Story = {
  args: {
    ...sharedArgs,
    currentPage: 6,
    totalPages: 6,
    correctPage: true,
    children: (
      <>
        <Alert slim type="info" headingLevel="h3">
          {lastPageMessage}
        </Alert>
        <ResponsiveTable />
      </>
    ),
  },
};

export const Loading: Story = {
  args: sharedArgs,
  render: () => <PaginatedTableLoading message="Loading opportunity results" />,
};

export const Error: Story = {
  args: sharedArgs,
  render: () => (
    <Alert slim noIcon type="error" headingLevel="h2" role="alert">
      We couldn’t load opportunity results. Try again.
    </Alert>
  ),
};

export const Empty: Story = {
  args: {
    ...sharedArgs,
    totalPages: 0,
    children: (
      <StatePanel>
        <p className="margin-y-0">No opportunities match these filters.</p>
      </StatePanel>
    ),
  },
};

export const Mobile: Story = {
  ...FirstPage,
  parameters: {
    ...meta.parameters,
    viewport: { defaultViewport: "mobile1" },
  },
};

export const Tablet: Story = {
  ...ManyPages,
  parameters: {
    ...meta.parameters,
    viewport: { defaultViewport: "tablet" },
  },
};
