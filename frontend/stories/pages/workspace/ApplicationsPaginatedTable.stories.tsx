import { ApplicationsPaginatedTable } from "src/app/[locale]/(base)/workspace/applications/_components/ApplicationsPaginatedTable";
import { fetchApplicationsPageAction } from "src/app/[locale]/(base)/workspace/applications/actions";
import {
  ApplicationDetail,
  ApplicationStatus,
} from "src/types/applicationResponseTypes";
import { fn, mocked } from "storybook/test";

import {
  AppRouterContext,
  AppRouterInstance,
} from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { ComponentType } from "react";
import { GridContainer } from "@trussworks/react-uswds";

import { PaginatedTableResponse } from "src/components/core/PaginatedTable";

// The applications page is an async server component that fetches from the API,
// so Storybook renders the client ApplicationsPaginatedTable directly with
// mocked, pre-fetched page data (the same `initialData` shape the page passes).
// The server action is replaced via sb.mock (see .storybook/preview.tsx) and
// serves the same seeded records, so the pagination controls work in Storybook.

const PAGE_SIZE = 25;
const TOTAL_RECORDS = 60;

const agencies = [
  "Department of Health and Human Services",
  "National Institutes of Health",
  "Administration for Children and Families",
  "Centers for Disease Control and Prevention",
];

const buildApplication = (index: number): ApplicationDetail => {
  const number = index + 1;
  const isOrganization = number % 3 !== 0;
  const day = String((number % 28) + 1).padStart(2, "0");
  const month = String((number % 12) + 1).padStart(2, "0");

  return {
    application_id: `application-${number}`,
    application_name: `Seeded application ${number}`,
    application_status:
      number % 4 === 0
        ? ApplicationStatus.SUBMITTED
        : ApplicationStatus.IN_PROGRESS,
    application_attachments: [],
    application_forms: [],
    organization: isOrganization
      ? {
          organization_id: `organization-${number}`,
          sam_gov_entity: {
            expiration_date: "2027-06-13",
            legal_business_name: `Example Organization ${(number % 5) + 1}`,
            uei: `UEI${String(number).padStart(9, "0")}`,
            ebiz_poc_email: "poc@example.com",
            ebiz_poc_first_name: "Example",
            ebiz_poc_last_name: "Contact",
          },
        }
      : null,
    users: {
      email: "applicant@example.com",
      user_id: "user-1",
    },
    competition: {
      closing_date: `2027-${month}-${day}`,
      opportunity: {
        opportunity_id: `opportunity-${number}`,
        opportunity_title: `Example funding opportunity ${number}`,
        agency_name: agencies[number % agencies.length],
      },
    } as unknown as ApplicationDetail["competition"],
  };
};

const seededApplications = Array.from({ length: TOTAL_RECORDS }, (_, index) =>
  buildApplication(index),
);

const buildPage = (
  page: number,
  records: ApplicationDetail[] = seededApplications,
): PaginatedTableResponse<ApplicationDetail> => {
  const start = (page - 1) * PAGE_SIZE;
  return {
    data: records.slice(start, start + PAGE_SIZE),
    paginationInfo: {
      page_offset: page,
      page_size: PAGE_SIZE,
      total_pages: Math.max(1, Math.ceil(records.length / PAGE_SIZE)),
      total_records: records.length,
    },
  };
};

const mockFetchPage = (records: ApplicationDetail[]) => () => {
  mocked(fetchApplicationsPageAction).mockImplementation((page: number) =>
    Promise.resolve(buildPage(page, records)),
  );
};

const storyRouter = {
  back: fn(),
  forward: fn(),
  refresh: fn(),
  hmrRefresh: fn(),
  push: fn(),
  replace: fn(),
  prefetch: fn(),
} as unknown as AppRouterInstance;

const meta = {
  title: "Pages/Workspace/Applications Paginated Table",
  component: ApplicationsPaginatedTable,
  parameters: {
    layout: "fullscreen",
    // The @storybook/nextjs-vite app router decorator crashes with Next.js 16
    // (its RedirectBoundary calls useRouter, which reads a LayoutRouterContext
    // `parentRenderTree` the decorator does not provide), so this story opts
    // out of it and supplies the app router contexts the table uses itself.
    nextjs: {
      appDirectory: false,
    },
  },
  decorators: [
    (Story: ComponentType) => (
      <AppRouterContext.Provider value={storyRouter}>
        <PathnameContext.Provider value="/workspace/applications">
          <GridContainer className="padding-y-4">
            <h1 className="margin-top-0 margin-bottom-7">Applications</h1>
            <Story />
          </GridContainer>
        </PathnameContext.Provider>
      </AppRouterContext.Provider>
    ),
  ],
  beforeEach: mockFetchPage(seededApplications),
};
export default meta;

export const FirstPage = {
  args: {
    initialPage: 1,
    initialData: buildPage(1),
  },
};

export const LastPage = {
  args: {
    initialPage: 3,
    initialData: buildPage(3),
  },
};

export const SinglePage = {
  beforeEach: mockFetchPage(seededApplications.slice(0, 8)),
  args: {
    initialPage: 1,
    initialData: buildPage(1, seededApplications.slice(0, 8)),
  },
};
